import { test } from "node:test"; import assert from "node:assert/strict";
import { AGENT_OPS, listAgentOps, runAgentOp, runAgentOpSample } from "./agent-ops.mjs";
test("all 10 products registered and every sample is callable", () => {
  assert.equal(AGENT_OPS.length, 10); assert.equal(listAgentOps().products.length, 10);
  for (const p of AGENT_OPS) { const r = runAgentOpSample(p.slug); assert.ok(r && r.ok !== false, `${p.slug} sample failed: ${JSON.stringify(r).slice(0, 200)}`); assert.match(p.live, /unresolved/); }
});
test("direct dispatch works per slug; unknown product fails closed", () => {
  assert.equal(runAgentOp("cache-lint", { chunks: ["a b", "a b"] }).findings.length, 1);
  assert.equal(runAgentOp("drift-radar", { before: { x: 1 }, after: { x: 9 }, thresholds: { x: 2 } }).drifted, true);
  assert.equal(runAgentOp("nope", {}).ok, false); assert.equal(runAgentOpSample("nope").ok, false);
});
test("cross-product: FoldAPI output lints clean of exact dups and its digest releases escrow via ledger receipt", () => {
  const folded = runAgentOp("fold-api", {}); assert.equal(folded.ok, true);
  assert.deepEqual(runAgentOp("cache-lint", { text: folded.output }).findings.filter((f) => f.rule_id === "exact_dup"), []);
  const esc = runAgentOpSample("outcome-escrow"); assert.equal(esc.release.ok, true); assert.equal(esc.release.escrow.state, "released");
});
