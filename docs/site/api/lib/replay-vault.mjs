/**
 * ReplayVault 0.1.0 - digest-bound trace storage + deterministic replay check.
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 * Default store is in-memory, unsealed (label says so). Chamber-seal /
 * depot-store at-rest sealing and live stage re-execution are unresolved:
 * replay runs only caller-supplied pure stage fns via adapters.stages.
 * Store failures return a visible NOT-saved envelope, never silent success.
 */
import { stableStringify, digestFixture } from "./network-health.mjs";
import { sha256hex } from "./context-compress.mjs";

export const REPLAY_VAULT_VERSION = "0.1.0";
export const REPLAY_VAULT_TOOL = "spl_agentops_replay_vault";
export const SAMPLE_STAGES = Object.freeze({ upper: (x) => String(x).toUpperCase(), bang: (x) => `${x}!` });
export function sampleTrace() {
  const steps = []; let cur = "hi";
  for (const [stage, fn] of Object.entries(SAMPLE_STAGES)) { const out = fn(cur); steps.push({ stage, input: cur, output: out, output_digest: sha256hex(String(out)) }); cur = out; }
  return { trace_id: "sample-trace-1", steps };
}

export function createMemoryVaultStore() {
  const byId = new Map();
  return { put(id, row) { byId.set(id, JSON.parse(JSON.stringify(row))); return { ok: true }; }, get(id) { const r = byId.get(id); return { ok: true, row: r ? JSON.parse(JSON.stringify(r)) : null }; } };
}
function writeFailed(detail) { return { ok: false, error: "store_write_failed", display: `ReplayVault write failed (store_write_failed). The trace was NOT saved.${detail ? ` Detail: ${String(detail).slice(0, 200)}` : ""}` }; }

export function createReplayVault(adapters = {}) {
  const store = adapters.store || createMemoryVaultStore();
  function put(trace) {
    if (!trace || !Array.isArray(trace.steps)) return { ok: false, reason: "missing_steps" };
    const id = digestFixture(trace); const row = { v: 1, id, trace, sealed: false, label: "assumption" };
    let w; try { w = store.put(id, row); } catch (e) { return writeFailed(e?.message || e); }
    if (!w || w.ok === false) return writeFailed(w?.reason || w?.error);
    return { ok: true, id, saved: true, sealed: false, tool: REPLAY_VAULT_TOOL, version: REPLAY_VAULT_VERSION };
  }
  function get(id) { let r; try { r = store.get(id); } catch (e) { return { ok: false, error: "corrupt_store", display: "ReplayVault read failed; nothing was loaded or overwritten." }; } return r?.row ? { ok: true, ...r.row } : { ok: false, reason: "unknown_trace" }; }
  function replay(idOrTrace, opts = {}) {
    const trace = typeof idOrTrace === "string" ? get(idOrTrace)?.trace : idOrTrace;
    if (!trace || !Array.isArray(trace.steps)) return { ok: false, reason: "unknown_trace" };
    const stages = opts.stages || adapters.stages || SAMPLE_STAGES;
    for (let i = 0; i < trace.steps.length; i++) {
      const s = trace.steps[i]; const fn = stages[s.stage];
      if (typeof fn !== "function") return { ok: false, reason: "missing_stage_fn", at_index: i, stage: s.stage };
      let out; try { out = fn(s.input); } catch (e) { return { ok: false, reason: "stage_threw", at_index: i, detail: String(e?.message || e).slice(0, 200) }; }
      if (sha256hex(String(out ?? "")) !== String(s.output_digest || sha256hex(String(s.output ?? "")))) return { ok: false, reason: "replay_diverged", at_index: i, stage: s.stage, expected_digest: s.output_digest ?? null, got_digest: sha256hex(String(out ?? "")) };
    }
    return { ok: true, replayed: trace.steps.length, head_digest: digestFixture(trace), tool: REPLAY_VAULT_TOOL, version: REPLAY_VAULT_VERSION, provenance: { label: "measured", source: "pure stage fns only" } };
  }
  return { put, get, replay, store };
}
export { stableStringify };
