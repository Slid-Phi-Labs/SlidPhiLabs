import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import { createTrajectory, appendStep, sealTrajectory, verifyTrajectory } from "./trajectory.mjs";
import { decide } from "./policy-decision.mjs";
import { createOutcomeLedger } from "./outcome-ledger.mjs";
import { createOutcomeEscrow } from "./outcome-escrow.mjs";
import { buildAuditPack } from "./audit-export.mjs";
import { warrantToolGate } from "./tool-gate.mjs";

const schemasDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "acn-protocol", "schemas");
const NEW_SCHEMAS = ["trajectory.json", "policy-decision.json", "outcome-receipt.json", "task-spec.json", "cap-exception.json"];

test("ACP conformance: new schemas exist, parse, and declare required fields", () => {
  for (const name of NEW_SCHEMAS) {
    const doc = JSON.parse(fs.readFileSync(path.join(schemasDir, name), "utf8"));
    assert.ok(Array.isArray(doc.required) && doc.required.length > 0, name);
    assert.equal(doc.type, "object", name);
  }
});

test("ACP conformance: end-to-end gateway -> ledger -> trajectory -> escrow -> audit", async () => {
  const secret = "conformance-secret-123";
  const gate = warrantToolGate(
    { headers: { authorization: "Bearer testkey123" } },
    { subject: { tool: "spl_a", action: "invoke", agent_id: "a1", task_id: "t1" }, usd: 0.1, warrant: { actions: ["invoke"], allow_hosts: ["*"], remaining_usd: 5 } },
  );
  assert.equal(gate.ok, true);
  const denied = decide({ subject: { tool: "spl_a", action: "spend" }, warrant: { actions: ["invoke"] } });
  assert.equal(denied.decision.decision, "deny");

  const ledger = createOutcomeLedger();
  const receipt = ledger.append({ stage: "run", tool: "spl_a", task_id: "t1", agent_id: "a1", verdict: "pass", input: "i", output: "o" }).receipt;

  let traj = createTrajectory({ task_id: "t1", agent_id: "a1" }).trajectory;
  traj = appendStep(traj, { stage: "run", tool: "spl_a", input_digest: receipt.input_digest, output_digest: receipt.output_digest, receipt_id: receipt.id, at: receipt.at }).trajectory;
  const sealed = sealTrajectory(traj, { secret }).trajectory;
  assert.equal(verifyTrajectory(sealed, { secret }).ok, true);

  const esc = createOutcomeEscrow();
  const held = esc.hold({ task_id: "t1", amount_cents: 250, expected_digest: receipt.output_digest }).escrow;
  assert.equal(esc.release(held.id, { receipt }).ok, true);

  const pack = await buildAuditPack({ rider_id: "a1" }, { readers: {
    listReceipts: () => [receipt], listOutcomes: () => ledger.list().receipts, listTrajectories: () => [sealed],
  } });
  assert.equal(pack.ok, true);
  assert.equal(pack.pack.outcomes.length, 1);
  assert.equal(pack.pack.trajectory_heads[0], sealed.head_digest);
  const failedPack = await buildAuditPack({ rider_id: "a1" }, { readers: { listReceipts: () => { throw new Error("down"); } } });
  assert.equal(failedPack.ok, false); assert.match(failedPack.display, /No audit pack/);
});
