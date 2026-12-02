/**
 * LoopBreaker 0.1.0 - pure repeated-call / no-progress detector over a trace.
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 * Deterministic/offline; consumes OutcomeReceipt-shaped steps only. Live
 * abort wiring: lib/governed-dispatch.mjs (per-task pre-check) and the
 * run-executor isKilled adapters in api/runs.js + api/hq.js.
 */
import { sha256hex } from "./context-compress.mjs";

export const LOOP_BREAKER_VERSION = "0.1.0";
export const LOOP_BREAKER_TOOL = "spl_agentops_loop_breaker";
const step = (tool, a, o) => ({ tool, args_digest: sha256hex(a), output_digest: sha256hex(o) });
export const SAMPLE_TRACE_LOOPING = Object.freeze([step("search", "q1", "r1"), step("fetch", "u1", "p1"), step("search", "q1", "r1"), step("fetch", "u1", "p1"), step("search", "q1", "r1")]);
export const SAMPLE_TRACE_PROGRESS = Object.freeze([step("search", "q1", "r1"), step("fetch", "u1", "p1"), step("write", "d1", "done")]);

function keyOf(s) { return `${String(s?.tool ?? "")}:${String(s?.args_digest ?? s?.input_digest ?? sha256hex(JSON.stringify(s?.args ?? "")))}`; }

/** detectLoops({trace, threshold=3, window}) -> {tripped, cycles, no_progress}. Never throws. */
export function detectLoops(input = {}, _adapters = {}) {
  const trace = Array.isArray(input?.trace) ? input.trace : Array.isArray(input?.steps) ? input.steps : null;
  if (!trace) return { ok: false, reason: "missing_trace", tool: LOOP_BREAKER_TOOL, version: LOOP_BREAKER_VERSION };
  const threshold = Math.max(2, Math.floor(Number(input.threshold)) || 3);
  const counts = new Map(); const outCounts = new Map();
  for (let i = 0; i < trace.length; i++) {
    const k = keyOf(trace[i]); const e = counts.get(k) || { key: k, tool: String(trace[i]?.tool ?? ""), count: 0, indices: [] };
    e.count++; e.indices.push(i); counts.set(k, e);
    const od = String(trace[i]?.output_digest ?? ""); if (od) outCounts.set(od, (outCounts.get(od) || 0) + 1);
  }
  const cycles = [...counts.values()].filter((c) => c.count >= threshold);
  const no_progress = [...outCounts.entries()].filter(([, n]) => n >= threshold).map(([output_digest, count]) => ({ output_digest, count }));
  const tripped = cycles.length > 0 || no_progress.length > 0;
  return { ok: true, tripped, decision: tripped ? "deny" : "allow", reason: tripped ? "loop_detected" : null, threshold, cycles, no_progress, steps: trace.length, tool: LOOP_BREAKER_TOOL, version: LOOP_BREAKER_VERSION, provenance: { label: "measured", source: "loop-breaker.mjs" }, input_digest: sha256hex(JSON.stringify(trace)), output_digest: sha256hex(JSON.stringify(cycles)) };
}
export const runLoopBreaker = detectLoops;
