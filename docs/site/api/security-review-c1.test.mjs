/** C1 tests (security review Dec 12, 2026): /api/ops + /api/runs admin
 * token, and /api/access-verify no longer treating a bare Stripe session
 * id as a secret. Uses injected fakes only — no network, no real keys.
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "c1-verify-"));
process.env.SALES_LEDGER_PATH = path.join(dir, "sales.jsonl");
process.env.STRIPE_SECRET_KEY = "sk_test_fake";
process.env.ACCESS_LINK_SECRET = "test-access-link-secret";
process.env.OPS_ADMIN_TOKEN = "test-ops-token-c1";

const { requireAdminToken, presentedAdminToken } = await import("./lib/admin-auth.mjs");
const { signAccessLink, verifyAccessLink } = await import("./lib/access-link.mjs");
const ops = (await import("./ops.js")).default;
const runs = (await import("./runs.js")).default;
const accessVerify = (await import("./access-verify.js")).default;

function mockRes() {
  let body = "";
  const res = {
    statusCode: 200, headers: {},
    setHeader(k, v) { this.headers[String(k).toLowerCase()] = String(v); },
    end(d) { if (d !== undefined) body += String(d); },
    // Express-style chain used by access-verify.js
    status(code) { this.statusCode = code; return this; },
    json(b) { this.end(JSON.stringify(b)); return this; },
  };
  return { res, json: () => JSON.parse(body) };
}
const call = async (handler, req) => {
  const m = mockRes();
  await handler(req, m.res);
  return { status: m.res.statusCode, headers: m.res.headers, json: m.json() };
};

// ---------- admin token unit ----------
test("C1 admin-auth: unset token fails closed", () => {
  assert.deepEqual(requireAdminToken({ headers: {} }, {}), { ok: false, status: 503, error: "admin_token_not_configured" });
});
test("C1 admin-auth: Bearer and X-Ops-Admin-Token both accepted; query ignored", () => {
  const env = { OPS_ADMIN_TOKEN: "sekret" };
  assert.equal(requireAdminToken({ headers: { authorization: "Bearer sekret" } }, env).ok, true);
  assert.equal(requireAdminToken({ headers: { "x-ops-admin-token": "sekret" } }, env).ok, true);
  assert.equal(requireAdminToken({ headers: { authorization: "Bearer wrong" } }, env).ok, false);
  assert.equal(presentedAdminToken({ headers: {}, query: { token: "sekret" } }), "");
});

// ---------- access link unit ----------
test("C1 access-link: round-trip, wrong session, tamper, expiry, no secret", () => {
  const env = { ACCESS_LINK_SECRET: "s3cr3t" };
  const minted = signAccessLink("cs_test_123", { env, nowSec: 1000 });
  assert.equal(minted.ok, true);
  assert.equal(verifyAccessLink(minted.token, "cs_test_123", { env, nowSec: 1500 }).ok, true);
  assert.equal(verifyAccessLink(minted.token, "cs_test_999", { env, nowSec: 1500 }).error, "access_link_session_mismatch");
  assert.equal(verifyAccessLink(minted.token + "x", "cs_test_123", { env, nowSec: 1500 }).error, "access_link_bad_sig");
  assert.equal(verifyAccessLink(minted.token, "cs_test_123", { env, nowSec: 1000 + 901 }).error, "access_link_expired");
  assert.equal(signAccessLink("cs_test_123", { env: {} }).error, "access_link_secret_missing");
  assert.equal(verifyAccessLink(minted.token, "cs_test_123", { env: {} }).error, "access_link_secret_missing");
});

// ---------- ops / runs gating ----------
test("C1 ops: unauthenticated ledger/audit-pack refused; authenticated works", async () => {
  const anon = await call(ops, { method: "GET", headers: {}, query: { action: "ledger", view: "sales" }, url: "/api/ops" });
  assert.equal(anon.status, 401);
  const authed = await call(ops, { method: "GET", headers: { authorization: "Bearer test-ops-token-c1" }, query: { action: "ledger", view: "sales" }, url: "/api/ops" });
  assert.equal(authed.status, 200);
  assert.ok(Array.isArray(authed.json.sales));
  assert.notEqual(authed.headers["access-control-allow-origin"], "*");
});

test("C1 runs: unauthenticated submit/poll refused; authenticated works", async () => {
  const anon = await call(runs, { method: "POST", headers: {}, body: { action: "submit", spec: { fn: "echo", args: {} } }, url: "/api/runs" });
  assert.equal(anon.status, 401);
  const authed = await call(runs, { method: "POST", headers: { authorization: "Bearer test-ops-token-c1" }, body: { action: "submit", spec: { fn: "echo", args: {} } }, url: "/api/runs" });
  assert.equal(authed.status, 200);
  assert.ok(authed.json.run_id);
});

// ---------- access-verify: bare session vs signed link ----------
const SESSION_BODY = {
  id: "cs_test_123",
  status: "complete",
  payment_status: "paid",
  mode: "payment",
  amount_total: 20000,
  amount_subtotal: 20000,
  currency: "usd",
  metadata: { sku: "chamber-year" },
  client_reference_id: "",
  customer_details: { email: "buyer@example.com" },
  customer_email: "buyer@example.com",
};

function stripeFetch(body, ok = true) {
  return async () => ({ ok, status: ok ? 200 : 404, json: async () => body });
}

test("C1 access-verify: bare session id gets deliverable but NO email, plus a signed link", async () => {
  const orig = globalThis.fetch;
  globalThis.fetch = stripeFetch(SESSION_BODY);
  try {
    const r = await call(accessVerify, { method: "GET", headers: {}, query: { session: "cs_test_123" }, url: "/api/access-verify" });
    assert.equal(r.status, 200);
    assert.equal(r.json.paid, true);
    assert.equal(r.json.email, null);
    assert.equal(r.json.deliverable?.entitlement?.email, null);
    assert.ok(!JSON.stringify(r.json).includes("buyer@example.com"), "email must appear nowhere in the bare response");
    assert.ok(typeof r.json.access_token === "string" && r.json.access_token.startsWith("splx1."));
    assert.equal(verifyAccessLink(r.json.access_token, "cs_test_123").ok, true);
    return r.json.access_token;
  } finally {
    globalThis.fetch = orig;
  }
});

test("C1 access-verify: signed link returns the email; tampered/expired links refused", async () => {
  const orig = globalThis.fetch;
  globalThis.fetch = stripeFetch(SESSION_BODY);
  try {
    const minted = signAccessLink("cs_test_123");
    assert.equal(minted.ok, true);
    const good = await call(accessVerify, { method: "GET", headers: {}, query: { session: "cs_test_123", access: minted.token }, url: "/api/access-verify" });
    assert.equal(good.status, 200);
    assert.equal(good.json.email, "buyer@example.com");

    const bad = await call(accessVerify, { method: "GET", headers: {}, query: { session: "cs_test_123", access: minted.token + "tamper" }, url: "/api/access-verify" });
    assert.equal(bad.status, 401);
    assert.equal(bad.json.error, "access_link_invalid");

    const other = signAccessLink("cs_test_999");
    const mismatch = await call(accessVerify, { method: "GET", headers: {}, query: { session: "cs_test_123", access: other.token }, url: "/api/access-verify" });
    assert.equal(mismatch.status, 401);
  } finally {
    globalThis.fetch = orig;
  }
});

test("C1 access-verify: unpaid session gets no link and no email", async () => {
  const orig = globalThis.fetch;
  globalThis.fetch = stripeFetch({ ...SESSION_BODY, payment_status: "unpaid", status: "open" });
  try {
    const r = await call(accessVerify, { method: "GET", headers: {}, query: { session: "cs_test_123" }, url: "/api/access-verify" });
    assert.equal(r.status, 200);
    assert.equal(r.json.paid, false);
    assert.equal(r.json.email, null);
    assert.equal(r.json.access_token, undefined);
  } finally {
    globalThis.fetch = orig;
  }
});
