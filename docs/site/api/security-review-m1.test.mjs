/** M1 tests (security review Dec 12, 2026): cheap legacy seats.
 * Before the fix, skuPriceCheck passed any SKU with no catalog price
 * (retired entries carry amount_cents 0), and ppp-checkout wrote the
 * client-chosen product into Stripe metadata — so a 50-cent metered
 * payment granted a gc-year seat. Fakes only; no network, no real keys. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "m1-verify-"));
process.env.AUTH_DIR = dir;
process.env.SALES_LEDGER_PATH = path.join(dir, "sales.jsonl");
process.env.STRIPE_SECRET_KEY = "sk_test_fake";
process.env.ACCESS_LINK_SECRET = "test-access-link-secret-m1";

const { skuPriceCheck } = await import("./access-verify.js");
const accessVerify = (await import("./access-verify.js")).default;
const pppCheckout = (await import("./ppp-checkout.js")).default;

test("M1: skuPriceCheck refuses unpriced, retired, and not-for-sale SKUs at any amount", () => {
  // Retired gc-year (catalog amount_cents 0) — the hole: passed before.
  assert.equal(skuPriceCheck({ sku: "gc-year", amountTotal: 50, mode: "payment" }).ok, false);
  assert.equal(skuPriceCheck({ sku: "gc-year", amountTotal: 36900, mode: "payment" }).ok, false);
  assert.equal(skuPriceCheck({ sku: "gc-month", amountTotal: 3700, mode: "payment" }).ok, false);
  assert.equal(skuPriceCheck({ sku: "chamber-day", amountTotal: 900, mode: "payment" }).ok, false);
  // No catalog entry at all.
  assert.equal(skuPriceCheck({ sku: "not-a-sku", amountTotal: 99999, mode: "payment" }).ok, false);
  assert.equal(skuPriceCheck({ sku: "ppp", amountTotal: 50, mode: "payment" }).ok, false);
  // Not-for-sale zero-price entry.
  assert.equal(skuPriceCheck({ sku: "arn-builder", amountTotal: 0, mode: "payment" }).ok, false);
  assert.equal(skuPriceCheck({ sku: "quikgater", amountTotal: 100, mode: "payment" }).ok, false);
  // Priced SKUs keep their existing behavior.
  assert.equal(skuPriceCheck({ sku: "lab-pass", amountTotal: 50, mode: "payment" }).ok, false);
  assert.equal(skuPriceCheck({ sku: "lab-pass", amountTotal: 89900, mode: "payment" }).ok, true);
  assert.equal(skuPriceCheck({ sku: "chamber-month", amountTotal: 0, mode: "subscription", fromMetadata: true }).ok, true);
  assert.equal(skuPriceCheck({ sku: "", amountTotal: 0 }).ok, true);
});

function mockRes() {
  let body = "";
  const res = {
    statusCode: 200, headers: {},
    setHeader(k, v) { this.headers[String(k).toLowerCase()] = String(v); },
    end(d) { if (d !== undefined) body += String(d); },
    status(code) { this.statusCode = code; return this; },
    json(b) { this.end(JSON.stringify(b)); return this; },
  };
  return { res, json: () => JSON.parse(body) };
}
const call = async (handler, req) => {
  const m = mockRes();
  await handler(req, m.res);
  return { status: m.res.statusCode, json: m.json() };
};

const realFetch = globalThis.fetch;
function stripeSessionFetch(session) {
  return async (url) => {
    assert.match(String(url), /checkout\/sessions\/cs_test/);
    return { ok: true, status: 200, json: async () => session };
  };
}

test("M1: 50-cent session with gc-year metadata grants no seat; legacy full price maps to the successor", async () => {
  const base = {
    id: "cs_test_m1", status: "complete", payment_status: "paid", mode: "payment",
    currency: "usd", customer_details: { email: "buyer@example.com" },
    metadata: { product: "gc-year" },
  };
  globalThis.fetch = stripeSessionFetch({ ...base, amount_total: 50, amount_subtotal: 50 });
  try {
    const cheap = await call(accessVerify, {
      method: "GET", headers: {}, query: { session: "cs_test_m1" }, url: "/api/access-verify?session=cs_test_m1",
    });
    assert.equal(cheap.status, 200);
    assert.equal(cheap.json.paid, true);
    assert.notEqual(cheap.json.product_hint, "gc-year");
    assert.notEqual(cheap.json.deliverable?.sku, "gc-year");
  } finally { globalThis.fetch = realFetch; }

  globalThis.fetch = stripeSessionFetch({ ...base, amount_total: 36900, amount_subtotal: 36900 });
  try {
    const legacy = await call(accessVerify, {
      method: "GET", headers: {}, query: { session: "cs_test_m1" }, url: "/api/access-verify?session=cs_test_m1",
    });
    // Old $369 gc-year payment -> live successor pcc-pro-year ($250), not gc-year.
    assert.equal(legacy.json.product_hint, "pcc-pro-year");
  } finally { globalThis.fetch = realFetch; }
});

test("M1: ppp-checkout never writes the client-chosen product into Stripe metadata", async () => {
  const bodies = [];
  globalThis.fetch = async (_url, opts) => {
    bodies.push(String(opts?.body || ""));
    return { ok: true, status: 200, json: async () => ({ id: "cs_test_ppp", url: "https://checkout.stripe.test/s/1" }) };
  };
  try {
    const out = await call(pppCheckout, {
      method: "POST",
      headers: { host: "www.slidphilabs.com" },
      body: { product: "gc-year", bytes: 2 * 1024 * 1024 * 1024, op: "compress" },
      url: "/api/ppp-checkout",
    });
    assert.equal(out.status, 200);
    assert.equal(out.json.mode, "checkout_session");
    assert.ok(bodies.length >= 1, "expected a Stripe session create call");
    const params = new URLSearchParams(bodies[0]);
    assert.equal(params.get("metadata[product]"), "ppp");
    assert.equal(params.get("metadata[sku]"), "ppp");
  } finally { globalThis.fetch = realFetch; }
});
