/** HQ agents/kill/approvals/canary/regression tests. Dual license: AGPL-3.0-or-later OR Commercial. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createAgentRegistry, UNKNOWN_SCORE } from "./hq-agents.mjs";
import { checkKill } from "./hq-kill.mjs";
import { createApprovalQueue } from "./hq-approvals.mjs";
import { evaluateRegression, resolveThresholds } from "./regression-gate.mjs";
import { assignCanary, rollbackPlan } from "./hq-canary.mjs";
import { createRunManager, RUN_AWAITING_APPROVAL, RUN_KILLED, RUN_QUEUED } from "./async-runs.mjs";
import { createRunExecutor } from "./run-executor.mjs";

const NOW = "2026-12-01T00:00:00.000Z";
const now = () => NOW;

test("registry: unknown score stays prior 50, bad input fail-closed", () => {
  const reg = createAgentRegistry({ now });
  const r = reg.register({ agent_id: "a1", hq_slug: "acme", owner: "o@x.co", budget_cents: 500 });
  assert.equal(r.ok, true);
  assert.equal(r.agent.benchhaus_score, UNKNOWN_SCORE);
  assert.equal(r.agent.score_provenance, "prior");
  assert.equal(r.agent.risk_tier, "observe");
  assert.equal(reg.register({ agent_id: "" }).ok, false);
  assert.equal(reg.register({ agent_id: "a2", hq_slug: "acme", risk_tier: "yolo" }).ok, false);
  assert.equal(reg.get("nope").ok, false);
});

test("registry JSONL round-trip via injectable fs; kill/revoke/revive", () => {
  const files = new Map();
  const fs = {
    readFile: (p) => { if (!files.has(p)) { const e = new Error("gone"); e.code = "ENOENT"; throw e; } return files.get(p); },
    appendFile: (p, s) => files.set(p, (files.get(p) || "") + s),
  };
  const a = createAgentRegistry({ path: "agents.jsonl", fs, now });
  a.register({ agent_id: "a1", hq_slug: "acme", benchhaus_score: 88 });
  assert.equal(a.kill("a1").agent.status, "killed");
  assert.equal(a.revive("a1").agent.status, "active");
  assert.equal(a.revoke("a1").agent.status, "revoked");
  assert.equal(a.revive("a1").ok, false); // revoked is terminal
  const b = createAgentRegistry({ path: "agents.jsonl", fs, now });
  assert.equal(b.load().ok, true);
  assert.equal(b.get("a1").agent.status, "revoked");
  assert.equal(b.get("a1").agent.benchhaus_score, 88);
});

test("checkKill: killAll/agent/run scopes and unreadable fail-closed", () => {
  assert.equal(checkKill({ settings: { killAll: true } }).reason, "kill_all");
  assert.equal(checkKill({ agent: { status: "killed" } }).scope, "agent");
  assert.equal(checkKill({ agent: { status: "revoked" } }).reason, "agent_revoked");
  assert.equal(checkKill({ run: { status: "killed" } }).scope, "run");
  assert.equal(checkKill(null).killed, true);
  assert.equal(checkKill({ unreadable: true }).killed, true);
  assert.equal(checkKill({ settings: { killAll: false } }).killed, false);
  assert.equal(checkKill({}).killed, false);
});

test("approvals: pending/expired never authorize; incidents open/resolve", () => {
  const q = createApprovalQueue({ now });
  const enq = q.enqueue({ run_id: "run_0001", agent_id: "a1", expires_at: "2026-12-02T00:00:00.000Z" });
  assert.equal(enq.ok, true);
  assert.equal(q.isApproved("run_0001"), false);
  assert.equal(q.approve(enq.approval.id, "owner").ok, true);
  assert.equal(q.isApproved("run_0001"), true);
  assert.equal(q.approve(enq.approval.id, "owner").ok, false);
  const old = q.enqueue({ run_id: "run_0002", expires_at: "2026-11-01T00:00:00.000Z" });
  assert.equal(q.approve(old.approval.id, "owner").reason, "approval_expired");
  assert.equal(q.isApproved("run_0002"), false);
  const inc = q.openIncident({ agent_id: "a1", severity: "high", summary: "loop" });
  assert.equal(inc.ok, true);
  assert.equal(q.listIncidents(true).length, 1);
  assert.equal(q.resolveIncident(inc.incident.id, "owner").ok, true);
  assert.equal(q.listIncidents(true).length, 0);
  assert.equal(q.openIncident({ severity: "bogus" }).ok, false);
});

test("async-runs: awaiting_approval blocks execution; approve queues; kill terminal", async () => {
  const m = createRunManager({ now, executor: async () => ({ receipts: [{ ok: 1 }] }) });
  const sub = m.submitRun({ task: "x" }, { awaitingApproval: true });
  assert.equal(sub.status, RUN_AWAITING_APPROVAL);
  assert.equal((await m.executeRun(sub.run_id)).ok, false); // never auto-executes
  assert.equal(m.pollRun(sub.run_id).run.status, RUN_AWAITING_APPROVAL);
  assert.equal(m.approveRun(sub.run_id).run.status, RUN_QUEUED);
  const done = await m.executeRun(sub.run_id);
  assert.equal(done.run.status, "completed");
  const s2 = m.submitRun({ task: "y" });
  assert.equal(m.killRun(s2.run_id).run.status, RUN_KILLED);
  assert.equal(m.completeRun(s2.run_id, { receipts: [] }).ok, false);
  const s3 = m.submitRun({ task: "z" }, { awaitingApproval: true });
  assert.equal(m.rejectRun(s3.run_id).run.status, "failed");
});

test("run-executor: isKilled aborts before first attempt; throwing probe = killed", async () => {
  let calls = 0;
  const ex = createRunExecutor({
    registry: { f: () => { calls += 1; return [{ ok: 1 }]; } },
    isKilled: () => true, sleep: async () => {},
  });
  assert.deepEqual(await ex({ fn: "f" }), { error: "killed", receipts: [] });
  assert.equal(calls, 0);
  const ex2 = createRunExecutor({
    registry: { f: () => [{ ok: 1 }] },
    isKilled: () => { throw new Error("unreadable"); }, sleep: async () => {},
  });
  assert.equal((await ex2({ fn: "f" })).error, "killed");
});

test("regression gate: missing baseline blocks; CI tie passes; cost/score/fail deltas", () => {
  assert.equal(evaluateRegression({ candidate: {} }).decision, "block");
  const tie = evaluateRegression({
    baseline: { spend_cents: 100, score: 80, ci: { lo: 70, hi: 90 }, fail_rate: 0.01 },
    candidate: { spend_cents: 105, score: 72, ci: { lo: 65, hi: 85 }, fail_rate: 0.015 },
  });
  assert.equal(tie.decision, "pass");
  assert.equal(tie.deltas.find((d) => d.metric === "score").tie, true);
  const bad = evaluateRegression({
    baseline: { spend_cents: 100, score: 80, fail_rate: 0.01 },
    candidate: { spend_cents: 200, score: 60, fail_rate: 0.2 },
  });
  assert.equal(bad.decision, "block");
  const warn = evaluateRegression({
    baseline: { spend_cents: 100, score: 80 },
    candidate: { spend_cents: 115, score: 79 },
  });
  assert.equal(warn.decision, "warn");
  assert.equal(warn.label, "measured");
  assert.ok(resolveThresholds({ cost_warn_pct: 0 }).cost_warn_pct > 0); // never 0/NaN
  assert.ok(resolveThresholds({ cost_warn_pct: NaN }).cost_warn_pct > 0);
});

test("canary: deterministic split, sunset blocked, block rolls back", () => {
  const a = assignCanary({ run_id: "run_0001", fraction: 0.5, stable_version: "1.0.0", candidate_version: "1.1.0" });
  const b = assignCanary({ run_id: "run_0001", fraction: 0.5, stable_version: "1.0.0", candidate_version: "1.1.0" });
  assert.equal(a.cohort, b.cohort);
  assert.equal(a.version, b.version);
  const all = assignCanary({ run_id: "run_0001", fraction: 1, stable_version: "1.0.0", candidate_version: "1.1.0" });
  assert.equal(all.cohort, "canary");
  const sunset = assignCanary({ run_id: "r", fraction: 1, stable_version: "1.0.0", candidate_version: "1.1.0", candidate_sunset: true });
  assert.equal(sunset.version, "1.0.0");
  const rb = rollbackPlan({ stable_version: "1.0.0", candidate_version: "1.1.0", gate_decision: "block", at: NOW });
  assert.equal(rb.action, "rollback");
  assert.equal(rb.pin, "1.0.0");
  assert.equal(rb.kill_candidate, true);
  assert.equal(rollbackPlan({ stable_version: "1.0.0", candidate_version: "1.1.0", gate_decision: "pass" }).action, "hold");
});
