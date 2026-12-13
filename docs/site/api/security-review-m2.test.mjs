/** M2 tests (security review Dec 12, 2026): /api/license-check was an
 * open enumeration oracle with up to 11 Stripe calls per request and no
 * rate limit. Now: per-IP rate limit, bounded fan-out (<=5 Stripe calls
 * per uncached request), 5-minute cache, id-format gating. Fake Stripe
 * fetch only; no network, no real keys. */
import { test } from "node:test";
import assert from "node:assert/strict";

process.env.STRIPE_SECRET_KEY = "sk_test_fake";
const handler = (await import("./license-check.js")).default;
const { clearLicenseLookupCache, resetLicenseRateLimit } = await import("./license-check.js");
const { createRateLimiter, clientIp } = await import("./lib/rate-limit.mjs");

function mockRes() {
  let body = "";
  const res = {
    statusCode: 200, headers: {},
    setHeader(k, v) { this.headers[String(k).toLowerCase()] = String(v); },
    end(d) { if (d !== undefined) body += String(d); },
  };
  return { res, json: () => JSON.parse(body) };
}
const call = async (req) => {
  const m = mockRes();
  await handler(req, m.res);
  return { status: m.res.statusCode, headers: m.res.headers, json: m.json() };
};
const req = (body, ip = "203.0.113.7") => ({
  method: "POST", headers: { "fly-client-ip": ip }, body, url: "/api/license-check",
});

const realFetch = globalThis.fetch;
function fakeStripe(routes) {
  const calls = [];
  globalThis.fetch = async (url) => {
    calls.push(String(url));
    for (const [match, data] of routes) {
      if (String(url).includes(match)) return { ok: true, json: async () => data };
    }
    return { ok: true, json: async () => ({ data: [] }) };
  };
  return calls;
}

test("M2: rate limiter unit — fixed window, retry-after, reset", () => {
  const lim = createRateLimiter({ limit: 3, windowMs: 1000 });
  assert.equal(lim.check("k", 0).ok, true);
  assert.equal(lim.check("k", 0).ok, true);
  assert.equal(lim.check("k", 0).ok, true);
  const over = lim.check("k", 0);
  assert.equal(over.ok, false);
  assert.equal(over.retryAfterMs, 1000);
  assert.equal(lim.check("k", 1001).ok, true, "new window admits again");
  assert.equal(lim.check("other", 1001).ok, true, "keys are independent");
  lim.reset();
  assert.equal(lim._size(), 0);
  assert.equal(clientIp({ headers: { "x-forwarded-for": "1.2.3.4, 5.6.7.8" } }), "5.6.7.8", "last XFF entry only");
  assert.equal(clientIp({ headers: { "fly-client-ip": "9.9.9.9" } }), "9.9.9.9");
});

test("M2: email lookup is bounded to 5 Stripe calls and cached", async () => {
  clearLicenseLookupCache(); resetLicenseRateLimit();
  const calls = fakeStripe([
    ["customers?email=buyer%40example.com", { data: [{ id: "cus_1" }, { id: "cus_2" }] }],
    ["customer=cus_1&status=active", { data: [] }],
    ["customer=cus_1&status=trialing", { data: [{ id: "sub_1", status: "trialing", current_period_end: 1700000000 }] }],
  ]);
  try {
    const out = await call(req({ email: "buyer@example.com" }));
    assert.equal(out.json.active, true);
    assert.equal(out.json.period_end, 1700000000);
    assert.ok(calls.length <= 5, `fan-out bound: ${calls.length} calls`);
    assert.ok(!calls.some((u) => u.includes("limit=10")), "no unbounded list pages");
    // Second identical lookup: cache serves it, zero new Stripe calls.
    const n = calls.length;
    const out2 = await call(req({ email: "buyer@example.com" }, "203.0.113.8"));
    assert.equal(out2.json.active, true);
    assert.equal(calls.length, n, "cached lookup makes no Stripe call");
  } finally { globalThis.fetch = realFetch; }
});

test("M2: inactive email still bounded; malformed ids make no Stripe call", async () => {
  clearLicenseLookupCache(); resetLicenseRateLimit();
  const calls = fakeStripe([
    ["customers?email=nobody%40example.com", { data: [{ id: "cus_9" }] }],
    ["customer=cus_9", { data: [] }],
  ]);
  try {
    const out = await call(req({ email: "nobody@example.com" }));
    assert.equal(out.json.active, false);
    assert.ok(calls.length <= 5, `fan-out bound: ${calls.length}`);
    const before = calls.length;
    const bad = await call(req({ subscription: "../../subscriptions" }));
    assert.equal(bad.json.active, false);
    assert.equal(calls.length, before, "malformed subscription id is not looked up");
    const bad2 = await call(req({ customer: "cus_'; DROP" }));
    assert.equal(bad2.json.active, false);
    assert.equal(calls.length, before, "malformed customer id is not looked up");
  } finally { globalThis.fetch = realFetch; }
});

test("M2: 11th request from one IP in a minute is 429 with Retry-After", async () => {
  clearLicenseLookupCache(); resetLicenseRateLimit();
  const calls = fakeStripe([["customers?email=", { data: [] }]]);
  try {
    let last;
    for (let i = 0; i < 11; i++) {
      last = await call(req({ email: `u${i}@example.com` }, "198.51.100.23"));
    }
    assert.equal(last.status, 429);
    assert.equal(last.json.error, "rate_limited");
    assert.ok(Number(last.headers["retry-after"]) > 0);
    // A different IP is unaffected.
    const other = await call(req({ email: "x@example.com" }, "198.51.100.24"));
    assert.notEqual(other.status, 429);
  } finally { globalThis.fetch = realFetch; }
});
