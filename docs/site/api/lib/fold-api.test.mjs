import { test } from "node:test"; import assert from "node:assert/strict";
import { foldContext, SAMPLE_FOLD } from "./fold-api.mjs";
test("allowed: sample folds under budget with subset proof verified", () => {
  const r = foldContext(SAMPLE_FOLD);
  assert.equal(r.ok, true); assert.equal(r.verified, true); assert.equal(r.mode, "fold");
  assert.ok(r.outTokens <= r.foldBudget || r.outTokens < r.inTokens);
  assert.match(r.output.toLowerCase(), /qubit/);
});
test("declined: irrelevant query refused (never filler); missing query fails closed", () => {
  const r = foldContext({ text: SAMPLE_FOLD.text, query: "zzzz nonexistent topic xyzzy", budget: 40 });
  assert.equal(r.ok, false);
  assert.equal(foldContext({ text: "hello world" }).reason, "missing_query");
});
