/**
 * ArN Workspace state 0.1.0 - demo workspace seeded through the real
 * AgentHQ owners (hq-agents, hq-approvals, async-runs, hq-kill).
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 *
 * Measured vs demo: riders/runs/approvals below are created by calling the
 * production owner modules in-memory, so their envelopes, fail-closed
 * expiry, and kill semantics are the real ones. Mandate text, warrants,
 * JWKS status, budget spend, and traces are DEMO FIXTURES (labeled
 * `label:"demo-fixture"` everywhere they appear) - no live credential is
 * issued, verified, or spent by this prototype. Canonical schemas and the
 * two shared fixtures are read from ../acn-protocol/schemas at build time.
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createAgentRegistry } from "../api/lib/hq-agents.mjs";
import { createApprovalQueue } from "../api/lib/hq-approvals.mjs";
import { createRunManager } from "../api/lib/async-runs.mjs";
import { checkKill } from "../api/lib/hq-kill.mjs";

export const ARN_WORKSPACE_VERSION = "0.1.0";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA_DIR = path.join(__dirname, "..", "acn-protocol", "schemas");

function readJson(p) {
  try { return JSON.parse(readFileSync(p, "utf8")); } catch { return null; }
}

export function listSchemas() {
  try {
    return readdirSync(SCHEMA_DIR).filter((f) => f.endsWith(".json")).sort();
  } catch { return []; }
}

/** ArN-native names for spec-workflow concepts (no Kiro terms/trade dress). */
export const ARN_TERMS = Object.freeze({
  spec: "Mandate",
  requirements: "Orders",
  design: "Route",
  tasks: "Legs",
  hooks: "Sentries",
  steering: "Standing Orders",
});

const DEMO = "demo-fixture";

function demoMandate() {
  return {
    label: DEMO,
    id: "mandate_demo_001",
    title: "Verify a rider credential at a merchant gate",
    orders: [
      { id: "ORD-1", text: "Gate accepts only unexpired, correctly scoped rider credentials.", state: "met" },
      { id: "ORD-2", text: "Every spend stays inside the warrant max_usd / max_calls caps.", state: "met" },
      { id: "ORD-3", text: "A refused or expired credential never authorizes execution.", state: "open" },
    ],
    route: [
      "Rider presents signed credential (warrant actions + allow_hosts).",
      "Gate checks JWKS signature, expiry, scope, then policy decision.",
      "Outcome receipt is filed; trajectory step links input/output digests.",
    ],
    legs: [
      { id: "LEG-1", text: "Register rider in AgentHQ registry", done: true },
      { id: "LEG-2", text: "Bind warrant scopes to gate actions", done: true },
      { id: "LEG-3", text: "Run verify pass against JWKS fixture", done: false },
      { id: "LEG-4", text: "File outcome receipt + trajectory step", done: false },
    ],
    sentries: [
      { id: "SEN-1", on: "run.completed", then: "file outcome receipt", enabled: true },
      { id: "SEN-2", on: "budget.threshold:80%", then: "enqueue owner approval", enabled: true },
      { id: "SEN-3", on: "credential.expired", then: "deny + open incident", enabled: false },
    ],
    standingOrders: [
      "Fail closed: unreadable kill/policy state means deny.",
      "Integer cents only for money; unknown eval score stays 50.",
    ],
  };
}

function demoInspector() {
  return {
    label: DEMO,
    jwks: {
      status: "fixture-only",
      detail: "No live JWKS fetched by this prototype. Production verify lives in Agent-Rider (rider.slidphilabs.com) - see README.",
      kid: "demo-kid-001", alg: "EdDSA",
    },
    credential: {
      warrant_id: "wrt_demo_0a1b2c", level: "L2", rider_jti: "demo-jti-001",
      actions: ["fetch", "invoke"], allow_hosts: ["rider.slidphilabs.com"],
      max_usd: 5, max_calls: 20, exp_label: "demo expiry (not a live token)",
    },
    budget: { cap_cents: 500, spent_cents: 137, calls_used: 6, calls_cap: 20 },
    traces: [
      { step: 1, stage: "register", tool: "hq-agents", verdict: "pass" },
      { step: 2, stage: "bind-warrant", tool: "warrant", verdict: "pass" },
      { step: 3, stage: "verify", tool: "jwks-verify (fixture)", verdict: "pending" },
    ],
  };
}

/**
 * Build a fresh workspace. Owners are real; every owner call result is
 * checked and surfaced in `ownerChecks` so a broken owner shows as a
 * degraded state instead of silent empty UI.
 */
export function createWorkspace(opts = {}) {
  const now = typeof opts.now === "function" ? opts.now : () => new Date().toISOString();
  const registry = createAgentRegistry({ now });
  const approvals = createApprovalQueue({ now });
  const runs = createRunManager({ now });
  const ownerChecks = [];
  const check = (name, r) => { ownerChecks.push({ name, ok: !!(r && r.ok) }); return r; };

  const riders = [
    { agent_id: "rider_alpha", hq_slug: "demo-hq", risk_tier: "act", tools: ["fetch", "invoke"], benchhaus_score: 82, budget_cents: 500, eval_status: "passed", owner: "corey" },
    { agent_id: "rider_bravo", hq_slug: "demo-hq", risk_tier: "observe", tools: ["fetch"], budget_cents: 200, owner: "corey" },
    { agent_id: "rider_charlie", hq_slug: "demo-hq", risk_tier: "spend", tools: ["invoke", "spend"], benchhaus_score: 64, budget_cents: 1000, eval_status: "pending", owner: "corey" },
  ];
  for (const r of riders) check(`register:${r.agent_id}`, registry.register(r));

  const r1 = check("submitRun:queued", runs.submitRun(
    { v: 1, task_id: "task_demo_verify", agent_id: "rider_alpha", tool: "jwks-verify", stage: "verify" }));
  const r2 = check("submitRun:awaiting", runs.submitRun(
    { v: 1, task_id: "task_demo_spend", agent_id: "rider_charlie", tool: "merchant-gate", stage: "spend" },
    { awaitingApproval: true }));
  const future = new Date(Date.parse(now()) + 3600_000).toISOString();
  const past = new Date(Date.parse(now()) - 3600_000).toISOString();
  check("enqueue:spend-approval", approvals.enqueue(
    { id: "appr_demo_spend", run_id: r2.run_id, agent_id: "rider_charlie", verdict: "spend_over_threshold", findings: ["budget.threshold:80% (demo)"], expires_at: future }));
  check("enqueue:expired-approval", approvals.enqueue(
    { id: "appr_demo_expired", run_id: r1.run_id, agent_id: "rider_alpha", verdict: "stale_review", findings: ["expired demo approval - must stay unapprovable"], expires_at: past }));

  const mandate = demoMandate();
  const events = [
    { at: now(), kind: "system", text: "ArN Workspace demo state seeded via hq-agents/hq-approvals/async-runs." },
    { at: now(), kind: "fixture", text: "Mandate, warrant, JWKS, budget-spend and traces are DEMO FIXTURES." },
  ];

  function snapshot() {
    const riderList = registry.list({ hq_slug: "demo-hq" });
    const runList = runs.listRuns();
    return {
      version: ARN_WORKSPACE_VERSION,
      label: "demo",
      terms: ARN_TERMS,
      ownerChecks,
      schemas: listSchemas(),
      fixtures: {
        outcomeReceipt: readJson(path.join(SCHEMA_DIR, "fixtures", "outcome-receipt.valid.json")),
        policyDecision: readJson(path.join(SCHEMA_DIR, "fixtures", "policy-decision.valid.json")),
      },
      riders: riderList.map((a) => ({ ...a, kill: checkKill({ agent: a }) })),
      sessions: runList.map((r) => ({
        session_id: `sess_${r.run_id}`, run_id: r.run_id, agent_id: r.spec?.agent_id || "",
        status: r.status, task_id: r.spec?.task_id || "", tool: r.spec?.tool || "",
      })),
      runs: runList,
      approvals: approvals.listApprovals(),
      mandate,
      inspector: demoInspector(),
      events: [...events],
    };
  }

  function decideApproval(id, decision, by = "owner") {
    const res = approvals.decide(id, decision, by);
    if (!res.ok) {
      events.push({ at: now(), kind: "deny", text: `Approval ${id} ${decision} refused: ${res.reason} (fail-closed).` });
      return res;
    }
    const runId = res.approval.run_id;
    const runRes = decision === "approved" ? runs.approveRun(runId) : runs.rejectRun(runId, "rejected_by_owner");
    events.push({ at: now(), kind: "approval", text: `Approval ${id} ${decision} by ${by}; run ${runId} -> ${runRes.ok ? runRes.run.status : runRes.error}.` });
    return { ok: true, approval: res.approval, run: runRes };
  }

  function killRun(runId) {
    const res = runs.killRun(runId);
    events.push({ at: now(), kind: res.ok ? "kill" : "deny", text: res.ok ? `Run ${runId} killed.` : `Kill ${runId} refused: ${res.error}.` });
    return res;
  }

  function toggleLeg(legId) {
    const leg = mandate.legs.find((l) => l.id === legId);
    if (!leg) return { ok: false, reason: "unknown_leg" };
    leg.done = !leg.done;
    events.push({ at: now(), kind: "leg", text: `${leg.id} "${leg.text}" -> ${leg.done ? "done" : "reopened"} (demo mandate).` });
    return { ok: true, leg: { ...leg } };
  }

  return { snapshot, decideApproval, killRun, toggleLeg, _owners: { registry, approvals, runs } };
}
