import { test } from "node:test";
import assert from "node:assert/strict";
import { createOutcomeEscrow } from "./outcome-escrow.mjs";
import { createOutcomeLedger } from "./outcome-ledger.mjs";

function receiptFor(escrow) {
  return createOutcomeLedger().append({ stage: "run", tool: "spl_a", task_id: escrow.task_id, verdict: "pass", output: "result" }).receipt;
}

test("allowed: verified pass receipt releases; refund and partial slash settle interfaces", () => {
  const esc = createOutcomeEscrow();
  const h = esc.hold({ task_id: "t1", amount_cents: 500, warrant_id: "wrt_1" });
  assert.equal(h.ok, true);
  const rel = esc.release(h.escrow.id, { receipt: receiptFor(h.escrow) });
  assert.equal(rel.ok, true); assert.equal(rel.escrow.state, "released"); assert.equal(rel.instruction.signed, false);
  const h2 = esc.hold({ task_id: "t2", amount_cents: 200 }).escrow;
  assert.equal(esc.slash(h2.id, { amount_cents: 50, reason: "bad output" }).escrow.amount_cents, 150);
  assert.equal(esc.refund(h2.id, { reason: "cancelled" }).escrow.state, "refunded");
});

test("declined: unattested/wrong-digest outcome stays held; store failure is visible", () => {
  const esc = createOutcomeEscrow();
  const h = esc.hold({ task_id: "t1", amount_cents: 100, expected_digest: "a".repeat(64) }).escrow;
  assert.equal(esc.release(h.id, { receipt: null }).reason, "missing_receipt");
  assert.equal(esc.release(h.id, { receipt: { verdict: "fail", output_digest: "a".repeat(64), task_id: "t1" } }).reason, "outcome_not_pass");
  assert.equal(esc.release(h.id, { receipt: receiptFor(h) }).reason, "digest_mismatch");
  assert.equal(esc.get(h.id).escrow.state, "held");
  const badStore = { save() { throw new Error("io"); }, get() { return { ok: true, row: null }; } };
  const failed = createOutcomeEscrow({ store: badStore }).hold({ task_id: "t1", amount_cents: 100 });
  assert.equal(failed.ok, false); assert.equal(failed.error, "store_write_failed"); assert.match(failed.display, /remain held/);
});
