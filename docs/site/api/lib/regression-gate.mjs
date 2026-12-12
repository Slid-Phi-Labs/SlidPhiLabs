/**
 * Regression gate 0.1.0 - quality+cost gate over snapshots (WS6).
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 *
 * Pure: evaluateRegression({ baseline, candidate, thresholds }) ->
 * { ok, decision: pass|warn|block, deltas[], label }. Snapshot shape:
 * { spend_cents?, cap_cents?, score?, ci?:{lo,hi}|[lo,hi], fail_rate?,
 * gid_score? }. Quality uses the benchhaus tie rule (overlapping CIs =
 * no regression). Missing baseline blocks [hypothesis]. Thresholds are
 * never 0/NaN: non-positive values fall back to defaults. Never throws.
 */
export const REGRESSION_GATE_VERSION = "0.1.0";
export const DEFAULT_THRESHOLDS = Object.freeze({
  cost_warn_pct: 10,
  cost_block_pct: 25,
  score_warn_points: 2,
  score_block_points: 5,
  fail_rate_warn: 0.02,
  fail_rate_block: 0.05,
});

const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : null; };

export function resolveThresholds(input = {}) {
  const src = isObj(input) ? input : {};
  const out = {};
  for (const [k, dflt] of Object.entries(DEFAULT_THRESHOLDS)) {
    const n = num(src[k]);
    out[k] = n !== null && n > 0 ? n : dflt;
  }
  if (out.cost_block_pct < out.cost_warn_pct) out.cost_block_pct = out.cost_warn_pct;
  if (out.score_block_points < out.score_warn_points) out.score_block_points = out.score_warn_points;
  if (out.fail_rate_block < out.fail_rate_warn) out.fail_rate_block = out.fail_rate_warn;
  return out;
}

/** Benchhaus tie rule, local copy of the overlap test (no import cycle). */
export function cisOverlap(ciA, ciB) {
  const norm = (c) => (Array.isArray(c) ? { lo: c[0], hi: c[1] } : (isObj(c) ? c : {}));
  const a = norm(ciA); const b = norm(ciB);
  const vals = [Number(a.lo), Number(a.hi), Number(b.lo), Number(b.hi)];
  if (!vals.every(Number.isFinite)) return false;
  return vals[0] <= vals[3] && vals[2] <= vals[1];
}

export function evaluateRegression(input = {}, adapters = {}) {
  try {
    const src = isObj(input) ? input : {};
    const baseline = src.baseline;
    const candidate = src.candidate;
    const label = "measured";
    if (!isObj(baseline)) {
      return { ok: true, decision: "block", deltas: [{ metric: "baseline", kind: "missing_baseline" }], label };
    }
    if (!isObj(candidate)) {
      return { ok: false, reason: "bad_candidate", decision: "block", deltas: [], label };
    }
    const t = resolveThresholds(src.thresholds || adapters.thresholds);
    const deltas = [];
    let decision = "pass";
    const raise = (level) => {
      if (level === "block") decision = "block";
      else if (level === "warn" && decision === "pass") decision = "warn";
    };

    const bSpend = num(baseline.spend_cents); const cSpend = num(candidate.spend_cents);
    if (bSpend !== null && cSpend !== null) {
      const pct = bSpend > 0 ? ((cSpend - bSpend) / bSpend) * 100 : (cSpend > 0 ? Infinity : 0);
      const kind = pct >= t.cost_block_pct ? "block" : pct >= t.cost_warn_pct ? "warn" : "ok";
      deltas.push({ metric: "spend_cents", baseline: bSpend, candidate: cSpend, delta_pct: pct === Infinity ? null : pct, kind });
      if (kind !== "ok") raise(kind);
    }
    const cap = num(candidate.cap_cents);
    if (cap !== null && cap > 0 && cSpend !== null && cSpend > cap) {
      deltas.push({ metric: "cap_cents", baseline: num(baseline.cap_cents), candidate: cap, kind: "block" });
      raise("block");
    }

    const bScore = num(baseline.score); const cScore = num(candidate.score);
    if (bScore !== null && cScore !== null) {
      const tie = baseline.ci && candidate.ci ? cisOverlap(baseline.ci, candidate.ci) : false;
      const drop = bScore - cScore;
      const kind = tie || drop <= 0 ? "ok" : drop >= t.score_block_points ? "block" : drop >= t.score_warn_points ? "warn" : "ok";
      deltas.push({ metric: "score", baseline: bScore, candidate: cScore, delta: -drop, tie, kind });
      if (kind !== "ok") raise(kind);
    }

    const bGid = num(baseline.gid_score); const cGid = num(candidate.gid_score);
    if (bGid !== null && cGid !== null) {
      const drop = bGid - cGid;
      const kind = drop >= t.score_block_points ? "block" : drop >= t.score_warn_points ? "warn" : "ok";
      deltas.push({ metric: "gid_score", baseline: bGid, candidate: cGid, delta: -drop, kind });
      if (kind !== "ok") raise(kind);
    }

    const bFail = num(baseline.fail_rate); const cFail = num(candidate.fail_rate);
    if (bFail !== null && cFail !== null) {
      const rise = cFail - bFail;
      const kind = rise >= t.fail_rate_block ? "block" : rise >= t.fail_rate_warn ? "warn" : "ok";
      deltas.push({ metric: "fail_rate", baseline: bFail, candidate: cFail, delta: rise, kind });
      if (kind !== "ok") raise(kind);
    }

    return { ok: true, decision, deltas, label, version: REGRESSION_GATE_VERSION };
  } catch {
    return { ok: false, reason: "gate_internal", decision: "block", deltas: [], label: "measured" };
  }
}
