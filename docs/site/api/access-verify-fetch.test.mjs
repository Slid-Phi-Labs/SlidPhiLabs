import { test } from "node:test";
import assert from "node:assert/strict";
import { fetchStripeSession } from "./access-verify.js";

// Mocked Stripe retrieval only - no Stripe object is created or fetched.
test("fetchStripeSession retrieves with bearer key via injected fetch", async () => {
  const seen = [];
  const fetchImpl = async (url, opts) => {
    seen.push({ url, opts });
    return {
      ok: true,
      status: 200,
      json: async () => ({
        id: "cs_test_abc",
        payment_status: "paid",
        status: "complete",
        mode: "subscription",
        amount_total: 7900,
        currency: "usd",
        metadata: { sku: "arn-team" },
      }),
    };
  };
  const out = await fetchStripeSession("cs_test_abc", "sk_test_dummy", fetchImpl);
  assert.equal(out.ok, true);
  assert.equal(out.status, 200);
  assert.equal(out.body.id, "cs_test_abc");
  assert.equal(
    seen[0].url,
    "https://api.stripe.com/v1/checkout/sessions/cs_test_abc"
  );
  assert.equal(seen[0].opts.headers.Authorization, "Bearer sk_test_dummy");
});

test("fetchStripeSession surfaces a Stripe 404 without throwing", async () => {
  const fetchImpl = async () => ({
    ok: false,
    status: 404,
    json: async () => ({ error: { message: "No such checkout session" } }),
  });
  const out = await fetchStripeSession("cs_test_missing", "sk_test_dummy", fetchImpl);
  assert.equal(out.ok, false);
  assert.equal(out.status, 404);
  assert.equal(out.body.error.message, "No such checkout session");
});

test("fetchStripeSession tolerates a non-JSON Stripe body", async () => {
  const fetchImpl = async () => ({
    ok: false,
    status: 502,
    json: async () => {
      throw new Error("not json");
    },
  });
  const out = await fetchStripeSession("cs_test_abc", "sk_test_dummy", fetchImpl);
  assert.equal(out.ok, false);
  assert.deepEqual(out.body, {});
});
