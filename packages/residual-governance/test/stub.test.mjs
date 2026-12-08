import { test } from "node:test";
import assert from "node:assert/strict";
import { createGate, withGovernance } from "../src/index.js";

test("public stub refuses loudly instead of faking a gate decision", () => {
  const gate = createGate();
  assert.equal(gate.last, null);
  assert.deepEqual(gate.log(), []);
  assert.throws(() => gate.check(), /real engine not present in public stub/);
});

test("withGovernance blocks the wrapped call", async () => {
  const blocked = withGovernance();
  await assert.rejects(() => blocked(), /real engine not present in public stub/);
});
