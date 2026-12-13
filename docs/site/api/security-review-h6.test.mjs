/** H6 (security review Dec 12, 2026): /api/money requires the owner token.
 * Fake token + tmp AUTH_DIR only. Every write, list, and single-read
 * action is gated; the three pure calculators stay public. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import handler from "./money.js";

process.env.AUTH_DIR = mkdtempSync(join(tmpdir(), "h6-money-"));

const GATED = [
  // writes (POST)
  ["POST", "payout-quote", { amount_cents: 100, address: "0xabc" }],
  ["POST", "payout-claim", { intent_id: "pi_aaaaaaaaaaaaaaaa" }],
  ["POST", "payout-executed", { intent_id: "pi_aaaaaaaaaaaaaaaa" }],
  ["POST", "order-record", { order_id: "o1", sku: "x", amount_cents: 1 }],
  ["POST", "dispute-open", { order_id: "nope-order", reason: "x" }],
  ["POST", "dispute-resolve", { dispute_id: "dp_aaaaaaaaaaaaaaaa", resolution: "refund" }],
  ["POST", "refund-execute", { dispute_id: "dp_aaaaaaaaaaaaaaaa" }],
  ["POST", "refund-claim", { dispute_id: "dp_aaaaaaaaaaaaaaaa" }],
  ["POST", "refund-settled", { dispute_id: "dp_aaaaaaaaaaaaaaaa" }],
  ["POST", "subscription-create", { rider_id: "s1", sku: "plan", interval: "month", amount_cents: 100 }],
  ["POST", "subscription-renew", { sub_id: "sub_aaaaaaaaaaaaaaaa" }],
  ["POST", "fee-split-many", { amount_cents: 1000, splits: [{ id: "a", bps: 10000 }] }],
  ["POST", "invoice", { team: "t", month: "2026-01" }],
  // reads + lists (GET)
  ["GET", "payout-intent", { intent_id: "pi_aaaaaaaaaaaaaaaa" }],
  ["GET", "payout-intents", {}],
  ["GET", "dispute", { dispute_id: "dp_aaaaaaaaaaaaaaaa" }],
  ["GET", "disputes", {}],
  ["GET", "refund", { dispute_id: "dp_aaaaaaaaaaaaaaaa" }],
  ["GET", "refunds-queued", {}],
  ["GET", "subscription", { sub_id: "sub_aaaaaaaaaaaaaaaa" }],
  ["GET", "subscriptions-due", {}],
];
const PUBLIC = [
  ["GET", "fee-split", { amount_cents: "1000" }],
  ["GET", "fiat-quote", { amount_cents: "500", sku: "testsku" }],
  ["GET", "prorate", { old_amount_cents: "1000", new_amount_cents: "2000", next_due: "2000", now_ms: "1000", period_ms: "3000" }],
];

function mockRes() {
  const headers = {};
  let body = "";
  return {
    res: {
      statusCode: 200,
      setHeader(k, v) { headers[String(k).toLowerCase()] = String(v); },
      end(d) { if (d !== undefined) body += String(d); },
    },
    headers,
    json() { return JSON.parse(body); },
  };
}
async function call(method, action, input, headers = {}) {
  const m = mockRes();
  const isGet = method === "GET";
  await handler(
    { method, headers, query: isGet ? { action, ...input } : { action }, body: isGet ? undefined : { action, ...input }, url: "/api/money" },
    m.res
  );
  return m;
}

test("H6: every write, list, and single-read action refuses without a token", async () => {
  const saved = process.env.OPS_ADMIN_TOKEN;
  process.env.OPS_ADMIN_TOKEN = "h6-admin-token";
  try {
    for (const [method, action, input] of GATED) {
      const m = await call(method, action, input);
      assert.equal(m.res.statusCode, 401, `${action} -> ${m.res.statusCode} ${JSON.stringify(m.json())}`);
      assert.equal(m.json().error, "unauthorized");
    }
    // Wrong token is refused too.
    const m = await call("GET", "payout-intents", {}, { authorization: "Bearer wrong" });
    assert.equal(m.res.statusCode, 401);
  } finally {
    if (saved === undefined) delete process.env.OPS_ADMIN_TOKEN;
    else process.env.OPS_ADMIN_TOKEN = saved;
  }
});

test("H6: unset token fails closed (503), never open", async () => {
  const saved = process.env.OPS_ADMIN_TOKEN;
  delete process.env.OPS_ADMIN_TOKEN;
  try {
    const m = await call("POST", "order-record", { order_id: "o1", sku: "x", amount_cents: 1 });
    assert.equal(m.res.statusCode, 503);
    assert.equal(m.json().error, "admin_token_not_configured");
    const m2 = await call("GET", "payout-intents", {});
    assert.equal(m2.res.statusCode, 503);
  } finally {
    if (saved === undefined) delete process.env.OPS_ADMIN_TOKEN;
    else process.env.OPS_ADMIN_TOKEN = saved;
  }
});

test("H6: valid token reaches gated actions; CORS is not a wildcard", async () => {
  const saved = process.env.OPS_ADMIN_TOKEN;
  process.env.OPS_ADMIN_TOKEN = "h6-admin-token";
  try {
    const auth = { authorization: "Bearer h6-admin-token" };
    for (const [method, action, input] of GATED) {
      const m = await call(method, action, input, auth);
      assert.ok(![401, 503].includes(m.res.statusCode), `${action} -> ${m.res.statusCode}`);
      assert.notEqual(m.headers["access-control-allow-origin"], "*");
    }
    // A list action actually lists (empty store in tmp AUTH_DIR).
    const m = await call("GET", "payout-intents", {}, auth);
    assert.equal(m.res.statusCode, 200);
    assert.deepEqual(m.json().intents, []);
  } finally {
    if (saved === undefined) delete process.env.OPS_ADMIN_TOKEN;
    else process.env.OPS_ADMIN_TOKEN = saved;
  }
});

test("H6: pure calculators stay public without a token", async () => {
  const saved = process.env.OPS_ADMIN_TOKEN;
  process.env.OPS_ADMIN_TOKEN = "h6-admin-token";
  try {
    for (const [method, action, input] of PUBLIC) {
      const m = await call(method, action, input);
      assert.equal(m.res.statusCode, 200, `${action} -> ${m.res.statusCode} ${JSON.stringify(m.json())}`);
      assert.equal(m.json().ok, true);
    }
  } finally {
    if (saved === undefined) delete process.env.OPS_ADMIN_TOKEN;
    else process.env.OPS_ADMIN_TOKEN = saved;
  }
});

test("H6: OPTIONS stays open (CORS preflight)", async () => {
  const m = mockRes();
  await handler({ method: "OPTIONS", headers: {}, query: {}, body: undefined, url: "/api/money" }, m.res);
  assert.equal(m.res.statusCode, 204);
});
