/** H4 (security review Dec 12, 2026): Rider credential must be verified.
 * Fake EC keys + fake JWKS only; no network. Tests: signature, expiry,
 * audience, issuer, alg, and the per-action gate in rider.js. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { createSign, generateKeyPairSync } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { verifyRiderJwt } from "./lib/rider-jwt.mjs";
import { verifyProtectedCredential } from "./lib/rider-credential.mjs";
import { sitePqDecisionAsync } from "./lib/pq-sentinels-gate.mjs";
import { signClaim } from "./lib/x402-claim.mjs";
import handler from "./rider.js";

const AUD = "https://www.slidphilabs.com";
const ISS = "https://rider.slidphilabs.com";
const NOW = 1780000000;

function b64url(buf) {
  return Buffer.from(buf).toString("base64url");
}
function makeKey() {
  const { publicKey, privateKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  return {
    pubJwk: publicKey.export({ format: "jwk" }),
    privKey: privateKey,
  };
}
function jwt({ key, kid = "k1", alg = "ES256", payload = {}, headerExtra = {}, signWith = null }) {
  const header = { alg, typ: "JWT", kid, ...headerExtra };
  const body = { iss: ISS, aud: AUD, exp: NOW + 900, iat: NOW - 10, agent_id: "agent-1", jti: "jti-1", ...payload };
  const input = `${b64url(JSON.stringify(header))}.${b64url(JSON.stringify(body))}`;
  const signer = createSign("sha256");
  signer.update(input, "utf8");
  const sig = signer.sign({ key: signWith || key.privKey, dsaEncoding: "ieee-p1363" });
  return `${input}.${b64url(sig)}`;
}
function jwksOf(key, kid = "k1") {
  return { keys: [{ ...key.pubJwk, kid, use: "sig", alg: "ES256" }] };
}

const keyA = makeKey();
const keyB = makeKey();
const JWKS = jwksOf(keyA);
const opts = { jwks: JWKS, audience: AUD, issuer: ISS, nowSec: NOW };

test("H4: valid ES256 Rider JWT verifies", () => {
  const v = verifyRiderJwt(jwt({ key: keyA }), opts);
  assert.equal(v.ok, true);
  assert.equal(v.agentId, "agent-1");
});

test("H4: forged signature, wrong key, tampered payload rejected", () => {
  assert.equal(verifyRiderJwt(jwt({ key: keyA, signWith: keyB.privKey }), opts).reason, "jwt_bad_signature");
  const good = jwt({ key: keyA });
  const parts = good.split(".");
  const tampered = `${parts[0]}.${b64url(JSON.stringify({ iss: ISS, aud: AUD, exp: NOW + 900, agent_id: "agent-2" }))}.${parts[2]}`;
  assert.equal(verifyRiderJwt(tampered, opts).reason, "jwt_bad_signature");
});

test("H4: expired, missing-exp, wrong audience/issuer, bad alg rejected", () => {
  assert.equal(verifyRiderJwt(jwt({ key: keyA, payload: { exp: NOW - 1 } }), opts).reason, "jwt_expired");
  assert.equal(verifyRiderJwt(jwt({ key: keyA, payload: { exp: undefined } }), opts).ok, false);
  assert.equal(verifyRiderJwt(jwt({ key: keyA, payload: { aud: "https://evil.example" } }), opts).reason, "jwt_bad_audience");
  assert.equal(verifyRiderJwt(jwt({ key: keyA, payload: { iss: "https://evil.example" } }), opts).reason, "jwt_bad_issuer");
  // alg confusion: HS256 header over an ES256 signature must not verify
  assert.equal(verifyRiderJwt(jwt({ key: keyA, alg: "HS256" }), opts).reason, "jwt_bad_alg");
  assert.equal(verifyRiderJwt(jwt({ key: keyA, alg: "none" }), opts).reason, "jwt_bad_alg");
});

test("H4: unconfigured audience/issuer fails closed, unknown kid fails", () => {
  assert.equal(verifyRiderJwt(jwt({ key: keyA }), { ...opts, audience: "" }).reason, "audience_unconfigured");
  assert.equal(verifyRiderJwt(jwt({ key: keyA }), { ...opts, issuer: "" }).reason, "issuer_unconfigured");
  assert.equal(verifyRiderJwt(jwt({ key: keyA, kid: "nope" }), opts).reason, "jwt_unknown_key");
  assert.equal(verifyRiderJwt("not-a-jwt", opts).reason, "jwt_malformed");
});

test("H4: protected credential — claim and owner pass, bare header fails", async () => {
  const saved = { ...process.env };
  process.env.X402_CLAIM_SECRET = "h4-fake-claim-secret";
  process.env.SPL_OWNER_TOKEN = "h4-owner-token-0123456789abcdef0123456789";
  process.env.RIDER_JWKS_JSON = JSON.stringify(JWKS);
  process.env.RIDER_TOKEN_AUDIENCE = AUD;
  process.env.RIDER_TOKEN_ISSUER = ISS;
  try {
    const claim = signClaim({ order_id: "ord-1", sku: "pcc-pro", email: null });
    assert.equal(claim.ok, true);
    const viaClaim = await verifyProtectedCredential(
      { authorization: `Bearer ${claim.token}` },
      { nowSec: NOW }
    );
    assert.equal(viaClaim.ok, true);
    assert.equal(viaClaim.via, "claim");
    const viaOwner = await verifyProtectedCredential(
      { "x-spl-owner-token": process.env.SPL_OWNER_TOKEN },
      { nowSec: NOW }
    );
    assert.equal(viaOwner.ok, true);
    assert.equal(viaOwner.via, "owner");
    const probe = await verifyProtectedCredential(
      { "x-agent-rider": "probe" },
      { nowSec: NOW }
    );
    assert.equal(probe.ok, false);
    const none = await verifyProtectedCredential({}, { nowSec: NOW });
    assert.equal(none.ok, false);
    assert.equal(none.reason, "rider_credential_required");
  } finally {
    for (const k of Object.keys(process.env)) if (!(k in saved)) delete process.env[k];
    Object.assign(process.env, saved);
  }
});

test("H4: async gate denies an unverified header, allows a verified one", async () => {
  process.env.SITE_PQ_SENTINELS = "1";
  const deny = await sitePqDecisionAsync({
    path: "/api/rider",
    headers: { "x-agent-rider": "probe" },
    verifyCredential: async () => ({ ok: false, reason: "jwt_bad_signature" }),
  });
  assert.equal(deny.ok, false);
  assert.equal(deny.reason, "rider_credential_unverified");
  const allow = await sitePqDecisionAsync({
    path: "/api/rider",
    headers: { "x-agent-rider": "probe" },
    verifyCredential: async () => ({ ok: true, via: "rider" }),
  });
  assert.equal(allow.ok, true);
  assert.equal(allow.reason, "traffic_credential_verified");
  const noVerifier = await sitePqDecisionAsync({
    path: "/api/rider",
    headers: { "x-agent-rider": "probe" },
  });
  assert.equal(noVerifier.ok, false);
  assert.equal(noVerifier.reason, "rider_credential_unverified");
  const pub = await sitePqDecisionAsync({ path: "/api/compress", headers: {} });
  assert.equal(pub.ok, true);
  delete process.env.SITE_PQ_SENTINELS;
});

// ---- rider.js per-action gate ----

function mockRes() {
  const headers = {};
  let body = "";
  return {
    res: {
      statusCode: 200,
      setHeader(k, v) { headers[k.toLowerCase()] = String(v); },
      end(d) { if (d !== undefined) body += String(d); },
    },
    json() { return JSON.parse(body); },
  };
}
const req = (method, query = {}, body = undefined, headers = {}) => ({ method, headers, query, body, url: "/api/rider" });
const SAFEGUARDS = { spendCapCents: 100, allowedCrossings: ["x"], velocityPerMin: 5, allowedTools: ["t"] };
const WAIVER = { accepted: true, version: "waiver-v1" };

function setEnv(pairs) {
  const saved = {};
  for (const [k, v] of Object.entries(pairs)) {
    saved[k] = process.env[k];
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  return () => {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  };
}

test("H4: rider writes without any credential fail closed", async () => {
  const restore = setEnv({
    OPS_ADMIN_TOKEN: undefined,
    SPL_OWNER_TOKEN: undefined,
    RIDER_JWKS_JSON: undefined,
    RIDER_TOKEN_AUDIENCE: undefined,
    RIDER_TOKEN_ISSUER: undefined,
    RIDER_STORE_DIR: mkdtempSync(join(tmpdir(), "h4-rider-")),
  });
  try {
    const m = mockRes();
    await handler(req("POST", {}, { action: "revoke-standing", rider_id: "sr_x" }), m.res);
    assert.ok([401, 503].includes(m.res.statusCode), `status ${m.res.statusCode}`);
    assert.notEqual(m.json().ok, true);
    const m2 = mockRes();
    await handler(req("POST", {}, { action: "post-stake", rider_id: "smoke", amount_cents: 100 }), m2.res);
    assert.ok([401, 503].includes(m2.res.statusCode));
  } finally {
    restore();
  }
});

test("H4: rider writes with admin token proceed; JWT bound to another rider is refused", async () => {
  const dir = mkdtempSync(join(tmpdir(), "h4-rider2-"));
  const restore = setEnv({
    OPS_ADMIN_TOKEN: "h4-admin-token",
    SPL_OWNER_TOKEN: undefined,
    RIDER_JWKS_JSON: JSON.stringify(JWKS),
    RIDER_TOKEN_AUDIENCE: AUD,
    RIDER_TOKEN_ISSUER: ISS,
    RIDER_STORE_DIR: dir,
  });
  try {
    const admin = { authorization: "Bearer h4-admin-token" };
    // Issue a standing rider as admin, then revoke it with a JWT for a
    // DIFFERENT subject (must be refused), then with the right subject.
    const issued = mockRes();
    await handler(req("POST", {}, { action: "issue-standing", safeguards: SAFEGUARDS, waiver: WAIVER }, admin), issued.res);
    assert.equal(issued.res.statusCode, 200, JSON.stringify(issued.json()));
    const riderId = issued.json().receipt.rider_id;
    const realNow = Math.floor(Date.now() / 1000);
    const live = (agent_id) => ({ exp: realNow + 900, iat: realNow - 10, agent_id });
    const wrongJwt = jwt({ key: keyA, payload: live("someone-else") });
    const wrong = mockRes();
    await handler(req("POST", {}, { action: "revoke-standing", rider_id: riderId }, { "x-agent-rider": wrongJwt }), wrong.res);
    assert.equal(wrong.res.statusCode, 403);
    assert.equal(wrong.json().error, "rider_subject_mismatch");
    // JWT whose agent_id equals the rider id passes subject binding.
    const selfJwt = jwt({ key: keyA, payload: live(riderId) });
    const self = mockRes();
    await handler(req("POST", {}, { action: "revoke-standing", rider_id: riderId }, { "x-agent-rider": selfJwt }), self.res);
    assert.equal(self.res.statusCode, 200, JSON.stringify(self.json()));
    // Admin revoke of the already-revoked record still answers 200
    // (revoke is idempotent over the stored record).
    const ok = mockRes();
    await handler(req("POST", {}, { action: "revoke-standing", rider_id: riderId }, admin), ok.res);
    assert.equal(ok.res.statusCode, 200);
    // slash-stake is admin/owner only: a valid-subject JWT is refused.
    const slash = mockRes();
    await handler(req("POST", {}, { action: "slash-stake", rider_id: riderId, amount_cents: 1, reason: "x" }, { "x-agent-rider": selfJwt }), slash.res);
    assert.equal(slash.res.statusCode, 401);
  } finally {
    restore();
  }
});

test("H4: rider reads stay open (verification lookups are not writes)", async () => {
  const restore = setEnv({
    OPS_ADMIN_TOKEN: undefined,
    RIDER_STORE_DIR: mkdtempSync(join(tmpdir(), "h4-rider3-")),
  });
  try {
    const m = mockRes();
    await handler(req("GET", { action: "bootstrap" }), m.res);
    assert.equal(m.res.statusCode, 200);
  } finally {
    restore();
  }
});
