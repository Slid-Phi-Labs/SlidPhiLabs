/**
 * Agent-ops barrel 0.1.0 - the 10 Governor-shared MVP modules, one surface.
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 * Usage (CLI): node agent-ops.mjs list | sample <slug> | <slug> '<json>'
 * Registers nothing with dispatch by itself (integration owner wires
 * spl_agentops_* names last); exposure here is library + CLI only.
 */
import { pathToFileURL } from "node:url";
import { lintContext, CACHE_LINT_VERSION, SAMPLE_CACHE_LINT } from "./cache-lint.mjs";
import { detectLoops, LOOP_BREAKER_VERSION, SAMPLE_TRACE_LOOPING } from "./loop-breaker.mjs";
import { createOutcomeLedger, OUTCOME_LEDGER_VERSION } from "./outcome-ledger.mjs";
import { runRouteBench, ROUTE_BENCH_VERSION } from "./route-bench.mjs";
import { generateFailurePack, FAILURE_FOUNDRY_VERSION } from "./failure-foundry.mjs";
import { buildPassport, verifyPassportDigest, PASSPORT_VERSION } from "./agent-passport.mjs";
import { createReplayVault, sampleTrace, REPLAY_VAULT_VERSION } from "./replay-vault.mjs";
import { foldContext, FOLD_API_VERSION, SAMPLE_FOLD } from "./fold-api.mjs";
import { evaluateDrift, DRIFT_RADAR_VERSION, SAMPLE_SNAPSHOTS } from "./drift-radar.mjs";
import { createOutcomeEscrow, ESCROW_VERSION } from "./outcome-escrow.mjs";

export * from "./cache-lint.mjs"; export * from "./loop-breaker.mjs"; export * from "./outcome-ledger.mjs";
export * from "./route-bench.mjs"; export * from "./failure-foundry.mjs"; export * from "./agent-passport.mjs";
export * from "./replay-vault.mjs"; export * from "./fold-api.mjs"; export * from "./drift-radar.mjs"; export * from "./outcome-escrow.mjs";

export const AGENT_OPS_VERSION = "0.1.0";
/** Local MVP status for every product. live = external integration state (honest: none wired). */
export const AGENT_OPS = Object.freeze([
  { slug: "cache-lint", name: "CacheLint", version: CACHE_LINT_VERSION, status: "mvp_local", live: "unresolved: no provider cache telemetry" },
  { slug: "loop-breaker", name: "LoopBreaker", version: LOOP_BREAKER_VERSION, status: "mvp_local", live: "unresolved: no run-executor abort wiring" },
  { slug: "outcome-ledger", name: "OutcomeLedger", version: OUTCOME_LEDGER_VERSION, status: "mvp_local", live: "unresolved: dispatch does not yet append on every run" },
  { slug: "route-bench", name: "RouteBench", version: ROUTE_BENCH_VERSION, status: "mvp_local", live: "unresolved: no live model/peer route calls; PUBLIC-STATIC fixtures" },
  { slug: "failure-foundry", name: "Failure Foundry", version: FAILURE_FOUNDRY_VERSION, status: "mvp_local", live: "unresolved: packs not yet consumed by a hosted runner" },
  { slug: "agent-passport", name: "Agent Passport", version: PASSPORT_VERSION, status: "mvp_local", live: "unresolved: card/warrant verification stays at TS/warrant owners" },
  { slug: "replay-vault", name: "ReplayVault", version: REPLAY_VAULT_VERSION, status: "mvp_local", live: "unresolved: in-memory unsealed default; chamber-seal/depot not wired" },
  { slug: "fold-api", name: "FoldAPI", version: FOLD_API_VERSION, status: "mvp_local", live: "unresolved: no dispatch registration (route prohibition honored)" },
  { slug: "drift-radar", name: "DriftRadar", version: DRIFT_RADAR_VERSION, status: "mvp_local", live: "unresolved: no scheduled snapshot pollers" },
  { slug: "outcome-escrow", name: "Outcome Escrow", version: ESCROW_VERSION, status: "mvp_local", live: "unresolved: unsigned instructions only; Tollkeeper/warrant rail executes" },
]);
export function listAgentOps() { return { ok: true, version: AGENT_OPS_VERSION, products: AGENT_OPS }; }

const SAMPLE_CARD = { agent_id: "a_sample", pk: "pk_sample", ring_id: "r1", caps: ["chat"], expires_at: "2099-01-01T00:00:00Z" };
/** Deterministic sample run per product (the shipped fixture, executed). */
export function runAgentOpSample(slug) {
  switch (slug) {
    case "cache-lint": return lintContext(SAMPLE_CACHE_LINT);
    case "loop-breaker": return detectLoops({ trace: SAMPLE_TRACE_LOOPING, threshold: 3 });
    case "outcome-ledger": return createOutcomeLedger().append({ stage: "run", tool: "spl_sample", task_id: "t_sample", verdict: "pass", input: "in", output: "out" });
    case "route-bench": return runRouteBench({});
    case "failure-foundry": { const r = generateFailurePack({}); return { ...r, files: undefined, file_count: r.manifest?.cases?.length ?? 0 }; }
    case "agent-passport": { const r = buildPassport({ card: SAMPLE_CARD, warrant: { id: "wrt_sample", exp: 9999999999, rider_jti: "j_sample", chain: [] } }); return { ...r, digest_verified: r.ok && verifyPassportDigest(r.passport).ok }; }
    case "replay-vault": { const v = createReplayVault(); const p = v.put(sampleTrace()); return { put: p, replay: p.ok ? v.replay(p.id) : p }; }
    case "fold-api": return foldContext(SAMPLE_FOLD);
    case "drift-radar": return evaluateDrift({ ...SAMPLE_SNAPSHOTS, thresholds: { price_cents: 10 } });
    case "outcome-escrow": { const e = createOutcomeEscrow(); const h = e.hold({ task_id: "t_sample", amount_cents: 500 }); const receipt = createOutcomeLedger().append({ stage: "run", tool: "spl_sample", task_id: "t_sample", verdict: "pass", output: "result" }).receipt; return { hold: h, release: h.ok ? e.release(h.escrow.id, { receipt }) : h }; }
    default: return { ok: false, reason: "unknown_product", slugs: AGENT_OPS.map((p) => p.slug) };
  }
}
/** Direct callable surface: runAgentOp(slug, input, adapters). Stateful tools take adapter factories via adapters. */
export function runAgentOp(slug, input = {}, adapters = {}) {
  switch (slug) {
    case "cache-lint": return lintContext(input, adapters);
    case "loop-breaker": return detectLoops(input, adapters);
    case "route-bench": return runRouteBench(input, adapters);
    case "failure-foundry": return generateFailurePack(input, adapters);
    case "agent-passport": return buildPassport(input);
    case "fold-api": return foldContext(input, adapters);
    case "drift-radar": return evaluateDrift(input, adapters);
    case "outcome-ledger": case "replay-vault": case "outcome-escrow": return runAgentOpSample(slug); // stateful: construct createOutcomeLedger/createReplayVault/createOutcomeEscrow directly for real use
    default: return { ok: false, reason: "unknown_product", slugs: AGENT_OPS.map((p) => p.slug) };
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [cmd, arg] = process.argv.slice(2);
  let out;
  if (!cmd || cmd === "list") out = listAgentOps();
  else if (cmd === "sample") out = runAgentOpSample(arg);
  else { let json = {}; try { json = arg ? JSON.parse(arg) : {}; } catch { out = { ok: false, reason: "bad_json_argument" }; } if (!out) out = runAgentOp(cmd, json); }
  console.log(JSON.stringify(out, null, 2));
  process.exit(out && out.ok === false && out.reason === "unknown_product" ? 2 : 0);
}
