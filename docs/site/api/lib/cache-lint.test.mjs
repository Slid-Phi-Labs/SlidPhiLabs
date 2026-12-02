import { test } from "node:test"; import assert from "node:assert/strict";
import { lintContext, SAMPLE_CACHE_LINT } from "./cache-lint.mjs";
test("allowed: duplicated chunk yields exact_dup with est tokens saved; sample is deterministic", () => {
  const r = lintContext({ chunks: ["alpha beta gamma", "unique words here", "Alpha  beta gamma"] });
  assert.equal(r.ok, true); assert.equal(r.findings.filter((f) => f.rule_id === "exact_dup").length, 1); assert.ok(r.est_tokens_saved > 0);
  assert.deepEqual(lintContext(SAMPLE_CACHE_LINT).findings, lintContext(SAMPLE_CACHE_LINT).findings);
});
test("declined: clean input has no findings; missing input fails closed", () => {
  assert.deepEqual(lintContext({ chunks: ["one two", "three four"] }).findings, []);
  assert.equal(lintContext({}).ok, false); assert.equal(lintContext(null).ok, false);
});
