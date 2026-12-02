/**
 * DriftRadar 0.1.0 - snapshot diff + numeric drift findings with cooldown.
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 * Pure/offline. Live snapshot collection (prices/scores pollers) is
 * unresolved; callers supply both snapshots.
 */
import { digestFixture, stableStringify } from "./network-health.mjs";

export const DRIFT_RADAR_VERSION = "0.1.0";
export const DRIFT_RADAR_TOOL = "spl_agentops_drift_radar";
export const SAMPLE_SNAPSHOTS = Object.freeze({
  before: { price_cents: 100, score: 0.9, routes: { a: 3 } },
  after: { price_cents: 150, score: 0.88, routes: { a: 3, b: 1 } },
});

function flatten(v, prefix = "", out = new Map()) {
  if (v !== null && typeof v === "object" && !Array.isArray(v)) for (const k of Object.keys(v).sort()) flatten(v[k], prefix ? `${prefix}.${k}` : k, out);
  else out.set(prefix, v);
  return out;
}

/** diffSnapshots({before, after}) -> {added, removed, changed[]}. Never throws on JSON input. */
export function diffSnapshots(input = {}) {
  if (input?.before == null || input?.after == null) return { ok: false, reason: "missing_snapshot", tool: DRIFT_RADAR_TOOL, version: DRIFT_RADAR_VERSION };
  const a = flatten(input.before); const b = flatten(input.after);
  const added = []; const removed = []; const changed = [];
  for (const k of b.keys()) if (!a.has(k)) added.push(k);
  for (const [k, from] of a) { if (!b.has(k)) removed.push(k); else if (stableStringify(from) !== stableStringify(b.get(k))) changed.push({ key: k, from, to: b.get(k), delta: typeof from === "number" && typeof b.get(k) === "number" ? b.get(k) - from : null }); }
  return { ok: true, added, removed, changed, tool: DRIFT_RADAR_TOOL, version: DRIFT_RADAR_VERSION, provenance: { label: "measured", source: "drift-radar diff" }, input_digest: digestFixture(input.before), output_digest: digestFixture(input.after) };
}

/** evaluateDrift({before, after, thresholds:{key:maxAbsDelta}, defaultThreshold}, adapters{nowMs, store:Map, cooldownMs}) */
export function evaluateDrift(input = {}, adapters = {}) {
  const d = diffSnapshots(input); if (!d.ok) return d;
  const thresholds = input.thresholds || {}; const def = Number(input.defaultThreshold);
  const nowMs = Number(adapters.nowMs) || 0; const cooldownMs = Math.max(0, Number(adapters.cooldownMs) || 0); const store = adapters.store instanceof Map ? adapters.store : null;
  const findings = [];
  for (const c of d.changed) {
    if (c.delta == null) continue;
    const th = Number(thresholds[c.key] ?? (Number.isFinite(def) ? def : NaN)); if (!Number.isFinite(th)) continue;
    if (Math.abs(c.delta) < th) continue;
    if (store && cooldownMs && nowMs - (store.get(c.key) || -Infinity) < cooldownMs) continue;
    if (store && cooldownMs) store.set(c.key, nowMs);
    findings.push({ id: `drift_${c.key}`, rule_id: "numeric_drift", severity: "warn", ...c, threshold: th, subject_digest: digestFixture(c) });
  }
  return { ...d, ok: true, findings, drifted: findings.length > 0 };
}
export const runDriftRadar = evaluateDrift;
