/**
 * HQ canary 0.1.0 - canary split + rollback metadata (WS6).
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 *
 * Deterministic bucket: sha256(run_id) mod 10000 < fraction*10000 routes
 * to the candidate version (injectable hash for tests). Rollback is
 * metadata only: re-pin the previous version + kill the candidate -
 * callers apply it through tool-versions resolution and hq-agents
 * setStatus. A regression-gate block verdict always rolls back; sunset
 * candidates never start. Pure; never throws.
 */
import { createHash } from "node:crypto";

export const HQ_CANARY_VERSION = "0.1.0";

const text = (v) => (v == null ? "" : String(v).trim());

export function canaryBucket(runId, hashFn) {
  const id = text(runId);
  if (!id) return null;
  const hex = typeof hashFn === "function"
    ? String(hashFn(id))
    : createHash("sha256").update(id, "utf8").digest("hex");
  const n = parseInt(hex.slice(0, 8), 16);
  return Number.isFinite(n) ? n % 10000 : null;
}

/**
 * Assign a run to stable or candidate.
 * input: { run_id, fraction (0..1), stable_version, candidate_version,
 *          candidate_sunset?, now? }
 */
export function assignCanary(input = {}, adapters = {}) {
  const stable = text(input.stable_version);
  const candidate = text(input.candidate_version);
  if (!stable) return { ok: false, reason: "bad_stable_version" };
  if (input.candidate_sunset === true) {
    return { ok: true, cohort: "stable", version: stable, reason: "candidate_sunset" };
  }
  const fraction = Number(input.fraction);
  if (!candidate || !Number.isFinite(fraction) || fraction <= 0) {
    return { ok: true, cohort: "stable", version: stable, reason: "no_canary" };
  }
  const bucket = canaryBucket(input.run_id, adapters.hashFn);
  if (bucket === null) return { ok: false, reason: "bad_run_id" };
  const isCanary = bucket < Math.min(1, fraction) * 10000;
  return {
    ok: true,
    cohort: isCanary ? "canary" : "stable",
    version: isCanary ? candidate : stable,
    bucket,
  };
}

/** Rollback metadata from a gate verdict. Block -> rollback; else hold. */
export function rollbackPlan(input = {}) {
  const stable = text(input.stable_version);
  const candidate = text(input.candidate_version);
  const decision = text(input.gate_decision || input.decision);
  const at = text(input.at) || new Date().toISOString();
  if (decision === "block") {
    return {
      ok: true, action: "rollback", at,
      pin: stable, previous_pin: candidate,
      kill_candidate: true, candidate_version: candidate,
      reason: "regression_block", label: "measured",
    };
  }
  return {
    ok: true, action: "hold", at,
    pin: candidate || stable, previous_pin: stable,
    kill_candidate: false, candidate_version: candidate,
    reason: decision === "warn" ? "regression_warn" : "gate_pass", label: "measured",
  };
}
