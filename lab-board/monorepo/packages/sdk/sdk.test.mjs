import { test } from "node:test";
import assert from "node:assert/strict";
import {
  issueIdentity,
  verifyIdentity,
  silentErrors,
  observeCall,
} from "./index.mjs";

test("sdk re-exports a working identity roundtrip", () => {
  const id = issueIdentity({ agent_id: "lab-sdk" });
  assert.equal(verifyIdentity(id).ok, true);
});

test("sdk refuses tampered and expired identities", () => {
  const good = issueIdentity({ agent_id: "lab-sdk" });
  const tampered = { ...good, sig: good.sig.slice(0, -2) + "AA" };
  assert.equal(verifyIdentity(tampered).reason, "bad_signature");
  const stale = issueIdentity({ agent_id: "lab-sdk", ttl_seconds: -10 });
  assert.equal(verifyIdentity(stale).reason, "expired");
});

test("sdk re-exports the silent-error rules", () => {
  assert.equal(
    silentErrors("const price = 1.25").some((row) => row.rule === "money-float"),
    true,
  );
  assert.equal(silentErrors("const priceCents = 125").length, 0);
});

test("sdk contract: token and verify result shapes are stable", () => {
  const id = issueIdentity({ agent_id: "lab-sdk" });
  assert.equal(typeof id.body, "string");
  assert.equal(typeof id.sig, "string");
  assert.equal(typeof id.public_key, "string");
  const result = verifyIdentity(id);
  assert.equal(result.ok, true);
  assert.equal(result.claims.agent_id, "lab-sdk");
  assert.equal(result.claims.alg, "Ed25519");
  assert.equal(typeof result.claims.exp, "number");
});

test("sdk observability: observeCall receipts carry no arguments", () => {
  const seen = [];
  const { value, receipt } = observeCall(
    "verifyIdentity",
    () => verifyIdentity(issueIdentity({ agent_id: "lab-sdk" })),
    { correlation_id: "test-corr-1", onReceipt: (r) => seen.push(r) },
  );
  assert.equal(value.ok, true);
  assert.equal(receipt.correlation_id, "test-corr-1");
  assert.equal(receipt.fn, "verifyIdentity");
  assert.equal(receipt.ok, true);
  assert.equal(typeof receipt.duration_ms, "number");
  assert.deepEqual(seen, [receipt]);
  assert.equal("body" in receipt, false);
  assert.equal("sig" in receipt, false);
});

test("sdk recovery: failed call is receipted, expired identity re-issues", () => {
  const seen = [];
  assert.throws(
    () =>
      observeCall("boom", () => {
        throw new Error("expected failure");
      }, { onReceipt: (r) => seen.push(r) }),
    /expected failure/,
  );
  assert.equal(seen[0].ok, false);
  assert.equal(seen[0].error, "expected failure");

  // Recovery path: an expired token is discarded, never repaired; a fresh
  // issue verifies. Re-running is safe because the SDK keeps no state.
  const stale = issueIdentity({ agent_id: "lab-sdk", ttl_seconds: -10 });
  assert.equal(verifyIdentity(stale).reason, "expired");
  const fresh = issueIdentity({ agent_id: "lab-sdk" });
  assert.equal(verifyIdentity(fresh).ok, true);
});
