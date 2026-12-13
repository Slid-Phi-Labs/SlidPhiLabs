/** M4 tests (security review Dec 12, 2026): the payment gateway
 * must not write unauthenticated challenges onto the ledger volume,
 * must cap the nonce store, and must rate-limit the card path
 * (card testing). Fake Stripe fetch only; no network, no real keys. */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const authDir = fs.mkdtempSync(path.join(os.tmpdir(), "m4-auth-"));
const nonceDir = fs.mkdtempSync(path.join(os.tmpdir(), "m4-nonces-"));
const savedEnv = { ...process.env };

before(() => {
  process.env.AUTH_DIR = authDir;
  process.env.GW_NONCE_DIR = nonceDir;
  process.env.X402_PAY_TO = "11111111111111111111111111111111";
  process.env.STRIPE_SECRET_KEY = "sk_test_fake";
  process.env.GW_MPP_ENABLED = "1";
  delete process.env.GW_ACP_ENABLED;
  delete process.env.GW_REQUIRE_RIDER;
  delete process.env.NOTION_TOKEN;
});
after(() => { process.env = { ...savedEnv }; });

const { issueChallenge, consumeChallenge, pruneNonces } = await import("./lib/payment-gateway.mjs");
const handler = (await import("./payment-gateway.js")).default;

function mockRes() {
  let body = "";
  return {
    res: { statusCode: 200, headers: {}, setHeader(k, v) { this.headers[String(k).toLowerCase()] = String(v); }, end(d) { if (d !== undefined) body += String(d); } },
    json: () => JSON.parse(body),
  };
}
const call = async (req) => {
  const m = mockRes();
  await handler(req, m.res);
  return { status: m.res.statusCode, json: m.json() };
};
// clientIp trusts the LAST X-Forwarded-For entry.
const ipReq = (ip, extra = {}) => ({ method: "POST", headers: { "x-forwarded-for": `203.0.113.1, ${ip}` }, query: {}, url: "/api/payment-gateway", body: { sku: "chamber-month", ...extra.body }, ...extra });

test("M4: default nonce store (no GW_NONCE_DIR) never lands under AUTH_DIR", () => {
  const env = { AUTH_DIR: authDir, X402_PAY_TO: "11111111111111111111111111111111" };
  const ch = issueChallenge({ sku: "chamber-month", amount_cents: 2000, env });
  assert.ok(ch.nonce);
  assert.equal(fs.readdirSync(authDir).length, 0, "AUTH_DIR must stay empty of nonce files");
  assert.equal(consumeChallenge({ nonce: ch.nonce, sku: "chamber-month", amount_cents: 2000, env }).ok, true);
});

test("M4: nonce store cap refuses issuance; stale entries are pruned so issuance recovers", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "m4-cap-"));
  const env = { GW_NONCE_DIR: dir, GW_MAX_NONCES: "3" };
  // Three fresh dummy entries fill the store.
  for (let i = 0; i < 3; i++) fs.writeFileSync(path.join(dir, `dummy${i}.json`), "{}\n");
  assert.throws(() => issueChallenge({ sku: "chamber-month", amount_cents: 2000, env }), /nonce store full/);
  // Age one entry past the TTL: pruning frees a slot and issuance works.
  const old = Date.now() / 1000 - 3600;
  fs.utimesSync(path.join(dir, "dummy0.json"), old, old);
  assert.equal(pruneNonces(env), 2);
  const ch = issueChallenge({ sku: "chamber-month", amount_cents: 2000, env });
  assert.ok(ch.nonce);
  assert.equal(consumeChallenge({ nonce: ch.nonce, sku: "chamber-month", amount_cents: 2000, env }).ok, true);
});

test("M4: challenge issuance is rate-limited per IP (61st POST -> 429)", async () => {
  const ip = "198.51.100.21";
  let last;
  for (let i = 0; i < 61; i++) last = await call(ipReq(ip));
  assert.equal(last.status, 429, JSON.stringify(last.json).slice(0, 200));
  assert.equal(last.json.error, "rate_limited");
  // A different IP is unaffected.
  const other = await call(ipReq("198.51.100.22"));
  assert.equal(other.status, 402);
});

test("M4: card-rail attempts are rate-limited per IP and per credential; the 11th never reaches Stripe", async () => {
  let stripeCalls = 0;
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    stripeCalls += 1;
    return { ok: true, json: async () => ({ id: "pi_m4", status: "succeeded", amount: 2000, amount_received: 2000 }) };
  };
  try {
    const ip = "198.51.100.31";
    const attempt = (bodyExtra, headers) => call({
      method: "POST", headers: { "x-forwarded-for": `203.0.113.1, ${ip}`, ...headers },
      query: {}, url: "/api/payment-gateway",
      body: { sku: "chamber-month", ...bodyExtra },
    });
    // 10 attempts with the same credential from one IP succeed.
    for (let i = 0; i < 10; i++) {
      const ch = issueChallenge({ sku: "chamber-month", amount_cents: 2000 });
      const r = await attempt({ nonce: ch.nonce, payment_credential: "spt_cardtest1" }, { "payment-credential": "spt_cardtest1" });
      assert.equal(r.status, 200, JSON.stringify(r.json).slice(0, 200));
    }
    assert.equal(stripeCalls, 10);
    // 11th from the same IP is refused before Stripe.
    const ch11 = issueChallenge({ sku: "chamber-month", amount_cents: 2000 });
    const refused = await attempt({ nonce: ch11.nonce, payment_credential: "spt_cardtest1" }, { "payment-credential": "spt_cardtest1" });
    assert.equal(refused.status, 429);
    assert.equal(stripeCalls, 10, "rate-limited attempt must not call Stripe");
    // Same credential from a DIFFERENT IP is also refused (per-credential limit).
    const ch12 = issueChallenge({ sku: "chamber-month", amount_cents: 2000 });
    const otherIp = await call({
      method: "POST", headers: { "x-forwarded-for": "203.0.113.1, 198.51.100.32", "payment-credential": "spt_cardtest1" },
      query: {}, url: "/api/payment-gateway", body: { sku: "chamber-month", nonce: ch12.nonce, payment_credential: "spt_cardtest1" },
    });
    assert.equal(otherIp.status, 429);
    assert.equal(stripeCalls, 10);
    // A fresh credential from a fresh IP still works.
    const ch13 = issueChallenge({ sku: "chamber-month", amount_cents: 2000 });
    const fresh = await call({
      method: "POST", headers: { "x-forwarded-for": "203.0.113.1, 198.51.100.33", "payment-credential": "spt_fresh9" },
      query: {}, url: "/api/payment-gateway", body: { sku: "chamber-month", nonce: ch13.nonce, payment_credential: "spt_fresh9" },
    });
    assert.equal(fresh.status, 200, JSON.stringify(fresh.json).slice(0, 200));
    assert.equal(stripeCalls, 11);
  } finally {
    globalThis.fetch = realFetch;
  }
});
