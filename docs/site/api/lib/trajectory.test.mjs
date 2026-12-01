import { test } from "node:test";
import assert from "node:assert/strict";
import { createTrajectory, appendStep, sealTrajectory, verifyTrajectory } from "./trajectory.mjs";

const secret = "test-secret-1234567890";
function build() {
  let t = createTrajectory({ task_id: "task_1", agent_id: "a1" }).trajectory;
  t = appendStep(t, { stage: "plan", tool: "spl_a", input: "in1", output: "out1", at: "2026-01-01T00:00:00Z" }).trajectory;
  t = appendStep(t, { stage: "run", tool: "spl_b", input: "out1", output: "out2", at: "2026-01-01T00:01:00Z" }).trajectory;
  return t;
}

test("allowed: hash-chained trajectory seals and verifies", () => {
  const sealed = sealTrajectory(build(), { secret }).trajectory;
  const v = verifyTrajectory(sealed, { secret });
  assert.equal(v.ok, true); assert.equal(v.steps, 2); assert.equal(v.sealed, true);
  assert.equal(sealed.steps[1].prev_digest, sealed.steps[0].digest);
});

test("declined: tamper, reorder, bad signature, sealed-append all fail closed", () => {
  const sealed = sealTrajectory(build(), { secret }).trajectory;
  const tampered = { ...sealed, steps: [{ ...sealed.steps[0], output_digest: "a".repeat(64) }, sealed.steps[1]] };
  assert.equal(verifyTrajectory(tampered, { secret }).reason, "step_tampered");
  const reordered = { ...sealed, steps: [sealed.steps[1], sealed.steps[0]] };
  assert.equal(verifyTrajectory(reordered, { secret }).ok, false);
  assert.equal(verifyTrajectory(sealed, { secret: "wrong-secret-123456" }).reason, "bad_signature");
  assert.equal(appendStep(sealed, { stage: "x", tool: "y" }).reason, "trajectory_sealed");
  assert.equal(createTrajectory({}).reason, "missing_task_id");
});
