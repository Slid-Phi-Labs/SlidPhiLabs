/**
 * ArN Workspace tests - run: node --test docs/site/arn-workspace/workspace.test.mjs
 * (from SlidPhiLabs root). Owners under test are the real hq-* modules;
 * fixtures/schemas are the canonical acn-protocol files.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorkspace, ARN_TERMS, listSchemas } from "./state.mjs";

const FIXED = "2026-12-01T12:00:00.000Z";
const fixedNow = () => FIXED;

test("snapshot carries all required panes + demo labeling", () => {
  const s = createWorkspace({ now: fixedNow }).snapshot();
  assert.equal(s.label, "demo");
  assert.ok(s.riders.length >= 3, "left rail riders");
  assert.ok(s.sessions.length >= 2, "left rail sessions");
  assert.ok(s.mandate.orders.length && s.mandate.legs.length && s.mandate.sentries.length, "mandate canvas");
  assert.equal(s.mandate.label, "demo-fixture");
  assert.ok(s.runs.length >= 2, "run timeline");
  assert.ok(s.events.length >= 2, "event stream");
  assert.equal(s.inspector.label, "demo-fixture");
  assert.equal(s.inspector.jwks.status, "fixture-only");
  assert.ok(Array.isArray(s.inspector.credential.actions));
  assert.ok(s.inspector.budget.cap_cents > 0);
  assert.ok(s.inspector.traces.length >= 1);
  assert.ok(s.ownerChecks.every((c) => c.ok), JSON.stringify(s.ownerChecks));
});

test("ArN terms rename spec concepts without Kiro vocabulary", () => {
  assert.deepEqual({ ...ARN_TERMS }, {
    spec: "Mandate", requirements: "Orders", design: "Route",
    tasks: "Legs", hooks: "Sentries", steering: "Standing Orders",
  });
});

test("canonical schemas + shared fixtures are read from acn-protocol", () => {
  const names = listSchemas();
  for (const n of ["task-spec.json", "policy-decision.json", "outcome-receipt.json", "warrant.json"]) {
    assert.ok(names.includes(n), `missing ${n}`);
  }
  const s = createWorkspace({ now: fixedNow }).snapshot();
  assert.equal(s.fixtures.policyDecision.decision, "allow");
  assert.equal(s.fixtures.outcomeReceipt.verdict, "pass");
});

test("unknown rider score stays prior 50 (owner rule, not perfect)", () => {
  const s = createWorkspace({ now: fixedNow }).snapshot();
  const bravo = s.riders.find((r) => r.agent_id === "rider_bravo");
  assert.equal(bravo.benchhaus_score, 50);
  assert.equal(bravo.score_provenance, "prior");
});

test("approving a live approval moves run awaiting_approval -> queued", () => {
  const ws = createWorkspace({ now: fixedNow });
  const before = ws.snapshot();
  const run = before.runs.find((r) => r.status === "awaiting_approval");
  assert.ok(run, "seeded awaiting run");
  const res = ws.decideApproval("appr_demo_spend", "approved", "owner");
  assert.equal(res.ok, true);
  assert.equal(res.run.run.status, "queued");
  const after = ws.snapshot();
  assert.equal(after.runs.find((r) => r.run_id === run.run_id).status, "queued");
});

test("expired approval cannot be approved (fail-closed owner rule)", () => {
  const ws = createWorkspace({ now: fixedNow });
  const res = ws.decideApproval("appr_demo_expired", "approved", "owner");
  assert.equal(res.ok, false);
  const s = ws.snapshot();
  assert.equal(s.approvals.find((a) => a.id === "appr_demo_expired").decision, "pending");
  assert.ok(s.events.some((e) => e.kind === "deny"), "refusal is visible in event stream");
});

test("rejecting moves run to failed; double-decide refused", () => {
  const ws = createWorkspace({ now: fixedNow });
  assert.equal(ws.decideApproval("appr_demo_spend", "rejected", "owner").ok, true);
  const s = ws.snapshot();
  assert.ok(s.runs.some((r) => r.status === "failed"));
  assert.equal(ws.decideApproval("appr_demo_spend", "approved", "owner").ok, false);
});

test("kill is terminal + leg toggle flips demo mandate progress", () => {
  const ws = createWorkspace({ now: fixedNow });
  const queued = ws.snapshot().runs.find((r) => r.status === "queued");
  assert.equal(ws.killRun(queued.run_id).ok, true);
  assert.equal(ws.killRun(queued.run_id).ok, false, "already terminal");
  assert.equal(ws.snapshot().runs.find((r) => r.run_id === queued.run_id).status, "killed");
  assert.equal(ws.toggleLeg("LEG-3").leg.done, true);
  assert.equal(ws.toggleLeg("LEG-3").leg.done, false);
  assert.equal(ws.toggleLeg("LEG-99").ok, false);
});
