import { test } from "node:test";
import assert from "node:assert/strict";
import {
  issueIdentity,
  verifyIdentity,
  verifyIdentitySafe,
} from "./index.mjs";

test("rider api package can issue an identity", () => {
  assert.equal(verifyIdentity(issueIdentity({ agent_id: "rider-api" })).ok, true);
});

test("tampered and expired identities are refused", () => {
  const good = issueIdentity({ agent_id: "rider-api" });
  const signature = Buffer.from(good.sig, "base64url");
  signature[0] ^= 1;
  const tampered = { ...good, sig: signature.toString("base64url") };
  assert.equal(verifyIdentity(tampered).reason, "bad_signature");
  const stale = issueIdentity({ agent_id: "rider-api", ttl_seconds: -10 });
  assert.equal(verifyIdentity(stale).reason, "expired");
});

test("rider api contract: token and claims shapes are stable", () => {
  const id = issueIdentity({ agent_id: "rider-api" });
  assert.equal(typeof id.body, "string");
  assert.equal(typeof id.sig, "string");
  assert.equal(typeof id.public_key, "string");
  const result = verifyIdentity(id);
  assert.equal(result.claims.agent_id, "rider-api");
  assert.equal(result.claims.alg, "Ed25519");
});

test("rider api observability: safe verify receipts carry no token", () => {
  const seen = [];
  const id = issueIdentity({ agent_id: "rider-api" });
  const result = verifyIdentitySafe(id, {
    correlation_id: "rider-test-1",
    onReceipt: (r) => seen.push(r),
  });
  assert.equal(result.ok, true);
  assert.equal(result.receipt.correlation_id, "rider-test-1");
  assert.equal(result.receipt.fn, "verifyIdentity");
  assert.equal(result.receipt.ok, true);
  assert.equal(typeof result.receipt.duration_ms, "number");
  assert.deepEqual(seen, [result.receipt]);
  assert.equal("body" in result.receipt, false);
  assert.equal("sig" in result.receipt, false);
  assert.equal("public_key" in result.receipt, false);
});

test("rider api recovery: malformed is refused, expired re-issues", () => {
  assert.equal(verifyIdentitySafe({}).reason, "malformed");
  assert.equal(verifyIdentitySafe(null).reason, "malformed");
  assert.equal(
    verifyIdentitySafe({ body: "x", sig: "y", public_key: "z" }).ok,
    false,
  );
  const stale = issueIdentity({ agent_id: "rider-api", ttl_seconds: -10 });
  assert.equal(verifyIdentitySafe(stale).reason, "expired");
  const fresh = issueIdentity({ agent_id: "rider-api" });
  assert.equal(verifyIdentitySafe(fresh).ok, true);
});
