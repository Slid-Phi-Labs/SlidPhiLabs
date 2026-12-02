import { test } from "node:test"; import assert from "node:assert/strict";
import { detectLoops, SAMPLE_TRACE_LOOPING, SAMPLE_TRACE_PROGRESS } from "./loop-breaker.mjs";
test("allowed: A-B-A-B repeat trips at threshold, progress trace does not", () => {
  const hit = detectLoops({ trace: SAMPLE_TRACE_LOOPING, threshold: 3 });
  assert.equal(hit.ok, true); assert.equal(hit.tripped, true); assert.equal(hit.decision, "deny");
  const fine = detectLoops({ trace: SAMPLE_TRACE_PROGRESS });
  assert.equal(fine.tripped, false); assert.equal(fine.decision, "allow");
});
test("declined: missing/invalid trace fails closed, never throws", () => {
  assert.equal(detectLoops({}).ok, false); assert.equal(detectLoops({ trace: "x" }).ok, false); assert.equal(detectLoops().ok, false);
});
