/**
 * Rider JWT verification (ES256, JWKS) — security review Dec 12, 2026, H4.
 * The Sentinel Gate previously accepted ANY non-empty X-Agent-Rider /
 * Authorization header as proof of a Rider credential. This module verifies
 * the token itself: ES256 signature against the Rider JWKS, expiry, audience
 * and issuer. Pure except for the JWKS fetch (injectable for tests).
 *
 * Configuration (env, never invented defaults):
 *   RIDER_JWKS_JSON       JWKS document as a JSON string (preferred in tests
 *                         and when the operator pins keys), or
 *   RIDER_JWKS_URL        JWKS endpoint (default https://rider.slidphilabs.com/.well-known/jwks.json)
 *   RIDER_TOKEN_AUDIENCE  required audience (aud claim must contain it)
 *   RIDER_TOKEN_ISSUER    required issuer (iss claim must equal it)
 * Verification fails closed when any of these is unconfigured, when the
 * JWKS cannot be fetched, or when the token fails any check. No default
 * audience/issuer is invented: the values are whatever the Rider service
 * mints, and the owner must confirm them (see FIX-LOG owner steps).
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 */
import { createPublicKey, createVerify } from "node:crypto";

export const DEFAULT_RIDER_JWKS_URL =
  "https://rider.slidphilabs.com/.well-known/jwks.json";
const JWKS_CACHE_TTL_MS = 5 * 60 * 1000;

let jwksCache = { url: null, at: 0, jwks: null };
export function clearRiderJwksCache() {
  jwksCache = { url: null, at: 0, jwks: null };
}

function b64urlToBuf(s) {
  const t = String(s || "").replace(/-/g, "+").replace(/_/g, "/");
  return Buffer.from(t + "=".repeat((4 - (t.length % 4)) % 4), "base64");
}

function parseJwt(token) {
  const raw = String(token || "").trim();
  const parts = raw.split(".");
  if (parts.length !== 3) return { ok: false, reason: "jwt_malformed" };
  let header;
  let payload;
  try {
    header = JSON.parse(b64urlToBuf(parts[0]).toString("utf8"));
    payload = JSON.parse(b64urlToBuf(parts[1]).toString("utf8"));
  } catch {
    return { ok: false, reason: "jwt_bad_payload" };
  }
  if (!header || typeof header !== "object" || !payload || typeof payload !== "object") {
    return { ok: false, reason: "jwt_bad_payload" };
  }
  return {
    ok: true,
    header,
    payload,
    signingInput: `${parts[0]}.${parts[1]}`,
    signature: b64urlToBuf(parts[2]),
  };
}

/** JWKS from env: RIDER_JWKS_JSON (JSON string). Returns null when unset/unparseable. */
export function jwksFromEnv(env = process.env) {
  const raw = env && typeof env.RIDER_JWKS_JSON === "string" ? env.RIDER_JWKS_JSON.trim() : "";
  if (!raw) return null;
  try {
    const jwks = JSON.parse(raw);
    if (jwks && Array.isArray(jwks.keys)) return jwks;
  } catch {
    return null;
  }
  return null;
}

export function riderJwtConfig(env = process.env) {
  const src = env && typeof env === "object" ? env : {};
  return {
    jwks: jwksFromEnv(src),
    jwksUrl: String(src.RIDER_JWKS_URL || DEFAULT_RIDER_JWKS_URL),
    audience: String(src.RIDER_TOKEN_AUDIENCE || "").trim(),
    issuer: String(src.RIDER_TOKEN_ISSUER || "").trim(),
  };
}

/** Fetch a JWKS document with a short in-memory cache. fetchImpl injectable. */
export async function fetchRiderJwks({ fetchImpl = globalThis.fetch, url = DEFAULT_RIDER_JWKS_URL, nowMs = Date.now } = {}) {
  const now = typeof nowMs === "function" ? nowMs() : nowMs;
  if (jwksCache.jwks && jwksCache.url === url && now - jwksCache.at < JWKS_CACHE_TTL_MS) {
    return { ok: true, jwks: jwksCache.jwks, cached: true };
  }
  if (typeof fetchImpl !== "function") return { ok: false, reason: "rider_jwks_unavailable" };
  let res;
  try {
    res = await fetchImpl(url, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(8000) });
  } catch {
    return { ok: false, reason: "rider_jwks_unavailable" };
  }
  let jwks;
  try {
    jwks = await res.json();
  } catch {
    return { ok: false, reason: "rider_jwks_unavailable" };
  }
  if (!res.ok || !jwks || !Array.isArray(jwks.keys)) return { ok: false, reason: "rider_jwks_unavailable" };
  jwksCache = { url, at: now, jwks };
  return { ok: true, jwks, cached: false };
}

function findKey(jwks, kid) {
  const keys = (jwks && Array.isArray(jwks.keys) ? jwks.keys : []).filter(
    (k) => k && k.kty === "EC" && k.crv === "P-256" && typeof k.x === "string" && typeof k.y === "string"
  );
  if (kid) return keys.find((k) => k.kid === kid) || null;
  return keys.length === 1 ? keys[0] : null;
}

/**
 * Verify a Rider JWT against a JWKS document. Pure (no I/O).
 * @returns {{ok:true, payload, agentId} | {ok:false, reason}}
 */
export function verifyRiderJwt(token, { jwks, audience, issuer, nowSec = Math.floor(Date.now() / 1000), revokedJtis = null } = {}) {
  if (!audience) return { ok: false, reason: "audience_unconfigured" };
  if (!issuer) return { ok: false, reason: "issuer_unconfigured" };
  if (!jwks || !Array.isArray(jwks.keys)) return { ok: false, reason: "rider_jwks_unconfigured" };
  const parsed = parseJwt(token);
  if (!parsed.ok) return parsed;
  const { header, payload, signingInput, signature } = parsed;
  if (header.alg !== "ES256") return { ok: false, reason: "jwt_bad_alg" };
  const key = findKey(jwks, header.kid);
  if (!key) return { ok: false, reason: "jwt_unknown_key" };
  if (signature.length !== 64) return { ok: false, reason: "jwt_bad_signature" };
  let pub;
  try {
    pub = createPublicKey({ key, format: "jwk" });
  } catch {
    return { ok: false, reason: "jwt_unknown_key" };
  }
  let valid = false;
  try {
    const v = createVerify("sha256");
    v.update(signingInput, "utf8");
    valid = v.verify({ key: pub, dsaEncoding: "ieee-p1363" }, signature);
  } catch {
    valid = false;
  }
  if (!valid) return { ok: false, reason: "jwt_bad_signature" };
  const now = Math.floor(Number(nowSec) || 0);
  if (typeof payload.exp !== "number" || !Number.isFinite(payload.exp)) {
    return { ok: false, reason: "jwt_expired" };
  }
  if (now >= payload.exp) return { ok: false, reason: "jwt_expired" };
  if (typeof payload.nbf === "number" && now < payload.nbf) return { ok: false, reason: "jwt_not_yet_valid" };
  if (payload.iss !== issuer) return { ok: false, reason: "jwt_bad_issuer" };
  const aud = payload.aud;
  const auds = Array.isArray(aud) ? aud : [aud];
  if (!auds.includes(audience)) return { ok: false, reason: "jwt_bad_audience" };
  const agentId = String(payload.agent_id || payload.sub || "").trim();
  if (!agentId) return { ok: false, reason: "jwt_no_subject" };
  if (payload.jti && revokedJtis && typeof revokedJtis.has === "function" && revokedJtis.has(payload.jti)) {
    return { ok: false, reason: "jwt_revoked" };
  }
  return { ok: true, payload, agentId };
}

/** Extract a bearer/JWT token from X-Agent-Rider or Authorization. */
export function riderTokenFromHeaders(headers) {
  const h = headers || {};
  const read = (name) => {
    const direct = h[name];
    if (direct) return String(direct);
    const found = Object.keys(h).find((k) => k.toLowerCase() === name);
    return found ? String(h[found]) : "";
  };
  const rider = read("x-agent-rider").trim();
  if (rider) return rider.replace(/^Bearer\s+/i, "").trim();
  const auth = read("authorization").trim();
  const m = /^Bearer\s+(.+)$/i.exec(auth);
  if (m && !/^spl1\./.test(m[1].trim())) return m[1].trim();
  return "";
}
