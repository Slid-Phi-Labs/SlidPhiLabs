import { test } from "node:test";
import assert from "node:assert/strict";
import { issueCapException, verifyCapException, effectiveCaps } from "./cap-exception.mjs";

const adapters = { secret: "cap-secret-1234567890" };

test("allowed: signed expiring exception verifies and raises effective caps only", () => {
  const i = issueCapException({ warrant_id: "wrt_1", extra_usd: 2, extra_calls: 3, approver: "op1", ttl_seconds: 600 }, adapters);
  assert.equal(i.ok, true);
  const v = verifyCapException(i.token, { warrant_id: "wrt_1" }, adapters);
  assert.equal(v.ok, true);
  const caps = effectiveCaps({ remaining_usd: 0.5, remaining_calls: 0 }, v);
  assert.equal(caps.remaining_usd, 2.5); assert.equal(caps.remaining_calls, 3);
});

test("declined: expired, tampered, mismatched, empty, and oversized exceptions denied", () => {
  const i = issueCapException({ warrant_id: "wrt_1", extra_usd: 1, approver: "op1", ttl_seconds: 60 }, adapters);
  assert.equal(verifyCapException(i.token, { warrant_id: "wrt_1", now: i.exception.exp + 1 }, adapters).reason, "cap_exception_expired");
  assert.equal(verifyCapException(i.token + "x", { warrant_id: "wrt_1" }, adapters).reason, "bad_signature");
  assert.equal(verifyCapException(i.token, { warrant_id: "wrt_2" }, adapters).reason, "warrant_mismatch");
  assert.equal(issueCapException({ warrant_id: "wrt_1", approver: "op1" }, adapters).reason, "empty_exception");
  assert.equal(issueCapException({ warrant_id: "wrt_1", approver: "op1", extra_usd: 99999 }, adapters).reason, "bad_extra_usd");
});
