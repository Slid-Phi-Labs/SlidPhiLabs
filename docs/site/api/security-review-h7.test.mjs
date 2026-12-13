/** H7 (security review Dec 12, 2026): ACH sessions complete as "unpaid"
 * and must not get access; async payment webhook events grant/revoke.
 * Injected fakes only — no network, no real keys. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createHmac } from "node:crypto";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "h7-verify-"));
process.env.SALES_LEDGER_PATH = path.join(dir, "sales.jsonl");
process.env.STRIPE_SUBS_PATH = path.join(dir, "stripe-subs.json");
process.env.STRIPE_SECRET_KEY = "sk_test_fake";
process.env.STRIPE_WEBHOOK_SECRET = "whsec_test_h7";

const accessVerify = (await import("./access-verify.js")).default;
const webhook = (await import("./stripe-webhook.js")).default;
const { extractStripeSale } = await import("./lib/stripe-webhook-verify.mjs");
const { applyStripeEvent, blankBook, hasAccess } = await import("./lib/stripe-subscriptions.mjs");

let sessionBody = null;
const realFetch = globalThis.fetch;
globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => sessionBody });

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
async function verify(session) {
  sessionBody = session;
  const m = mockRes();
  await accessVerify(
    { method: "GET", headers: {}, query: { session: session.id }, url: "/api/access-verify" },
    m.res
  );
  return { status: m.res.statusCode, json: m.json() };
}
function stripeSession(overrides = {}) {
  return {
    id: "cs_ach_1",
    status: "complete",
    payment_status: "unpaid",
    mode: "payment",
    amount_total: 2000,
    amount_subtotal: 2000,
    currency: "usd",
    metadata: { sku: "chamber-month" },
    customer_details: { email: "buyer@example.com" },
    ...overrides,
  };
}
function writeBook(record, sessionId) {
  const book = blankBook();
  book.subs[record.sub_id] = record;
  if (sessionId) book.by_session[sessionId] = record.sub_id;
  fs.writeFileSync(process.env.STRIPE_SUBS_PATH, JSON.stringify(book));
}

test("H7: completed-but-unpaid ACH session gets no access", async () => {
  const r = await verify(stripeSession());
  assert.equal(r.status, 200);
  assert.equal(r.json.paid, false);
  assert.equal(r.json.payment_status, "unpaid");
  assert.equal(r.json.deliverable.state, "not_paid");
});

test("H7: paid session still gets access", async () => {
  const r = await verify(stripeSession({ id: "cs_paid_1", payment_status: "paid" }));
  assert.equal(r.json.paid, true);
  assert.notEqual(r.json.deliverable.state, "not_paid");
});

test("H7: subscription book overrides the session lookup both ways (C1 preserved)", async () => {
  const future = Math.floor(Date.now() / 1000) + 86400;
  writeBook({ sub_id: "sub_live", status: "active", access_until: future, sku: "rider-solo", customer: "cus_1" }, "cs_sub_1");
  const granted = await verify(stripeSession({
    id: "cs_sub_1", mode: "subscription", subscription: "sub_live", payment_status: "unpaid",
  }));
  assert.equal(granted.json.paid, true, "live book record grants despite unpaid session lookup");
  assert.equal(granted.json.subscription.access, true);
  writeBook({ sub_id: "sub_dead", status: "canceled", access_until: 1, sku: "rider-solo", customer: "cus_1" }, "cs_sub_2");
  const revoked = await verify(stripeSession({
    id: "cs_sub_2", mode: "subscription", subscription: "sub_dead", payment_status: "paid",
  }));
  assert.equal(revoked.json.paid, false, "revoked book record revokes despite paid session lookup");
  assert.equal(revoked.json.subscription.access, false);
  fs.rmSync(process.env.STRIPE_SUBS_PATH, { force: true });
  const pending = await verify(stripeSession({
    id: "cs_sub_3", mode: "subscription", subscription: "sub_new", payment_status: "unpaid",
  }));
  assert.equal(pending.json.paid, false);
  assert.equal(pending.json.subscription.pending_webhook, true);
});

test("H7: extractStripeSale — async succeeded records, async failed/unpaid do not", () => {
  const ok = extractStripeSale({
    type: "checkout.session.async_payment_succeeded",
    data: { object: { id: "cs_ach_2", payment_status: "paid", amount_total: 2000, currency: "usd", metadata: { sku: "chamber-month" } } },
  });
  assert.equal(ok.sale.orderId, "cs_ach_2");
  assert.equal(
    extractStripeSale({
      type: "checkout.session.async_payment_succeeded",
      data: { object: { id: "cs_ach_3", payment_status: "unpaid", amount_total: 2000 } },
    }).ignored,
    true
  );
  assert.equal(
    extractStripeSale({
      type: "checkout.session.async_payment_failed",
      data: { object: { id: "cs_ach_4", payment_status: "unpaid" } },
    }).reason,
    "async_payment_failed"
  );
  assert.equal(
    extractStripeSale({
      type: "checkout.session.completed",
      data: { object: { id: "cs_ach_5", payment_status: "unpaid", amount_total: 2000 } },
    }).reason,
    "unpaid"
  );
});

test("H7: applyStripeEvent — async succeeded grants a subscription, payment mode does not", () => {
  const book = blankBook();
  const out = applyStripeEvent(book, {
    id: "evt_async_sub",
    type: "checkout.session.async_payment_succeeded",
    data: { object: { id: "cs_async_sub", mode: "subscription", subscription: "sub_async", customer: "cus_9", metadata: { sku: "rider-solo" } } },
  }, { intervalFor: () => "month", nowSec: 1780000000 });
  assert.equal(out.action, "granted");
  assert.equal(hasAccess(book.subs.sub_async, 1780000000), true);
  const book2 = blankBook();
  const out2 = applyStripeEvent(book2, {
    id: "evt_async_pay",
    type: "checkout.session.async_payment_succeeded",
    data: { object: { id: "cs_async_pay", mode: "payment", metadata: { sku: "x" } } },
  }, { nowSec: 1780000000 });
  assert.equal(out2.action, "not_subscription");
});

test("H7: webhook — async succeeded records the sale, async failed records nothing", async () => {
  async function post(event) {
    const raw = Buffer.from(JSON.stringify(event), "utf8");
    const t = Math.floor(Date.now() / 1000);
    const sig = createHmac("sha256", process.env.STRIPE_WEBHOOK_SECRET)
      .update(Buffer.concat([Buffer.from(`${t}.`), raw])).digest("hex");
    const m = mockRes();
    await webhook(
      { method: "POST", headers: { "stripe-signature": `t=${t},v1=${sig}` }, rawBody: raw, body: undefined },
      m.res
    );
    return { status: m.res.statusCode, json: m.json() };
  }
  const ok = await post({
    id: "evt_h7_ok",
    type: "checkout.session.async_payment_succeeded",
    data: { object: { id: "cs_h7_ach", mode: "payment", payment_status: "paid", amount_total: 2000, currency: "usd", metadata: { sku: "chamber-month" } } },
  });
  assert.equal(ok.status, 200);
  assert.equal(ok.json.recorded, true);
  assert.equal(ok.json.order_id, "cs_h7_ach");
  const failed = await post({
    id: "evt_h7_fail",
    type: "checkout.session.async_payment_failed",
    data: { object: { id: "cs_h7_fail", mode: "payment", payment_status: "unpaid", amount_total: 2000, currency: "usd", metadata: { sku: "chamber-month" } } },
  });
  assert.equal(failed.status, 200);
  assert.equal(failed.json.ignored, true);
  const ledger = fs.readFileSync(process.env.SALES_LEDGER_PATH, "utf8");
  assert.ok(ledger.includes("cs_h7_ach"));
  assert.ok(!ledger.includes("cs_h7_fail"));
  globalThis.fetch = realFetch;
});
