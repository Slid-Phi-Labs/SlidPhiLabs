/**
 * Trajectory 0.1.0 - hash-linked signed trajectory evidence.
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 *
 * Steps are hash-chained (prev_digest -> step digest) so reorder, drop, or
 * edit of any step breaks verification. Sealing signs the head digest with
 * HMAC-SHA256 under an adapter-supplied secret (same w1-style discipline as
 * warrant.mjs; no new crypto). Pure; never throws on bad input.
 */
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const TRAJECTORY_VERSION = 1;
export const GENESIS_DIGEST = "0".repeat(64);

function isPlain(v) { return v !== null && typeof v === "object" && !Array.isArray(v); }

/** Canonical JSON: sorted keys, compact separators, integers only (signed payloads). */
export function canonicalize(v) {
  if (v === null || v === undefined) return "null";
  if (Array.isArray(v)) return `[${v.map(canonicalize).join(",")}]`;
  if (typeof v === "object") {
    return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canonicalize(v[k])}`).join(",")}}`;
  }
  if (typeof v === "number") {
    if (!Number.isInteger(v)) throw new Error("non_integer_in_signed_payload");
    return String(v);
  }
  if (typeof v === "string" && /[^\x00-\x7F]/.test(v)) throw new Error("non_ascii_in_signed_payload");
  return JSON.stringify(v);
}

export function sha256Hex(text) {
  return createHash("sha256").update(String(text ?? ""), "utf8").digest("hex");
}

function text(v) { return v == null ? "" : String(v); }
function digestOf(v) {
  if (/^[0-9a-fA-F]{64}$/.test(text(v))) return text(v).toLowerCase();
  return sha256Hex(typeof v === "string" ? v : canonicalizeLoose(v));
}
function canonicalizeLoose(v) {
  // Loose variant for hashing arbitrary tool input/output (not signed).
  if (v === null || v === undefined) return "null";
  if (Array.isArray(v)) return `[${v.map(canonicalizeLoose).join(",")}]`;
  if (typeof v === "object") {
    return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canonicalizeLoose(v[k])}`).join(",")}}`;
  }
  return JSON.stringify(v) ?? "null";
}
export function digestValue(v) { return digestOf(v); }

export function stepDigest(step) {
  const body = {
    i: step.i, stage: step.stage, tool: step.tool, at: step.at,
    input_digest: step.input_digest, output_digest: step.output_digest,
    receipt_id: step.receipt_id ?? null, prev_digest: step.prev_digest,
  };
  return sha256Hex(canonicalize(body));
}

export function createTrajectory(input = {}, adapters = {}) {
  const src = isPlain(input) ? input : {};
  const task_id = text(src.task_id).trim();
  if (!task_id) return { ok: false, reason: "missing_task_id" };
  const now = typeof adapters.now === "function" ? adapters.now() : new Date().toISOString();
  return {
    ok: true,
    trajectory: {
      v: TRAJECTORY_VERSION,
      trajectory_id: text(src.trajectory_id).trim() || `traj_${sha256Hex(task_id + now).slice(0, 16)}`,
      task_id,
      signer: text(src.signer || src.agent_id).trim() || null,
      steps: [],
      head_digest: GENESIS_DIGEST,
      evidence_refs: Array.isArray(src.evidence_refs) ? src.evidence_refs.map((e) => text(e).slice(0, 128)).slice(0, 32) : [],
      created_at: now,
      label: "assumption",
    },
  };
}

export function appendStep(trajectory, stepInput = {}, adapters = {}) {
  if (!isPlain(trajectory) || !Array.isArray(trajectory.steps)) return { ok: false, reason: "bad_trajectory" };
  if (trajectory.sig) return { ok: false, reason: "trajectory_sealed" };
  const src = isPlain(stepInput) ? stepInput : {};
  const stage = text(src.stage).trim(); const tool = text(src.tool).trim();
  if (!stage || !tool) return { ok: false, reason: "missing_step_fields" };
  const now = text(src.at) || (typeof adapters.now === "function" ? adapters.now() : new Date().toISOString());
  let step;
  try {
    step = {
      i: trajectory.steps.length, stage, tool, at: now,
      input_digest: digestOf(src.input_digest ?? src.input ?? ""),
      output_digest: digestOf(src.output_digest ?? src.output ?? ""),
      receipt_id: src.receipt_id ? text(src.receipt_id).slice(0, 128) : null,
      prev_digest: trajectory.head_digest || GENESIS_DIGEST,
    };
    step.digest = stepDigest(step);
  } catch (e) { return { ok: false, reason: text(e.message) || "canonicalize_failed" }; }
  const next = { ...trajectory, steps: [...trajectory.steps, step], head_digest: step.digest };
  return { ok: true, trajectory: next, step };
}

function secretOf(adapters) {
  if (adapters && typeof adapters.secret === "string" && adapters.secret.length >= 8) return adapters.secret;
  if (typeof adapters?.signDigest === "function") return null;
  return "";
}

/** Seal: sign {trajectory_id, head_digest, steps count}. Requires adapters.secret or adapters.signDigest. */
export function sealTrajectory(trajectory, adapters = {}) {
  if (!isPlain(trajectory) || !Array.isArray(trajectory.steps)) return { ok: false, reason: "bad_trajectory" };
  let payload;
  try {
    payload = canonicalize({ trajectory_id: trajectory.trajectory_id, head_digest: trajectory.head_digest, steps: trajectory.steps.length, signer: trajectory.signer ?? null });
  } catch (e) { return { ok: false, reason: text(e.message) || "canonicalize_failed" }; }
  try {
    let sig;
    if (typeof adapters.signDigest === "function") sig = text(adapters.signDigest(payload));
    else {
      const s = secretOf(adapters);
      if (!s) return { ok: false, reason: "missing_signing_secret" };
      sig = createHmac("sha256", s).update(payload).digest("base64url");
    }
    if (!sig) return { ok: false, reason: "signing_failed" };
    return { ok: true, trajectory: { ...trajectory, sig, sig_payload_digest: sha256Hex(payload) } };
  } catch { return { ok: false, reason: "signing_failed" }; }
}

export function verifyTrajectory(trajectory, adapters = {}) {
  if (!isPlain(trajectory) || !Array.isArray(trajectory.steps)) return { ok: false, reason: "bad_trajectory" };
  let prev = GENESIS_DIGEST;
  for (let idx = 0; idx < trajectory.steps.length; idx++) {
    const step = trajectory.steps[idx];
    if (!isPlain(step)) return { ok: false, reason: "bad_step", at: idx };
    if (step.i !== idx) return { ok: false, reason: "step_reordered", at: idx };
    if (step.prev_digest !== prev) return { ok: false, reason: "chain_broken", at: idx };
    let expect;
    try { expect = stepDigest(step); } catch (e) { return { ok: false, reason: text(e.message) || "canonicalize_failed", at: idx }; }
    if (expect !== step.digest) return { ok: false, reason: "step_tampered", at: idx };
    prev = step.digest;
  }
  if (trajectory.head_digest !== prev) return { ok: false, reason: "head_mismatch" };
  if (trajectory.sig) {
    let payload;
    try {
      payload = canonicalize({ trajectory_id: trajectory.trajectory_id, head_digest: trajectory.head_digest, steps: trajectory.steps.length, signer: trajectory.signer ?? null });
    } catch (e) { return { ok: false, reason: text(e.message) || "canonicalize_failed" }; }
    try {
      if (typeof adapters.verifyDigest === "function") {
        if (!adapters.verifyDigest(payload, trajectory.sig)) return { ok: false, reason: "bad_signature" };
      } else {
        const s = secretOf(adapters);
        if (!s) return { ok: false, reason: "missing_verification_secret" };
        const expectSig = createHmac("sha256", s).update(payload).digest("base64url");
        const a = Buffer.from(text(trajectory.sig)); const b = Buffer.from(expectSig);
        if (a.length !== b.length || !timingSafeEqual(a, b)) return { ok: false, reason: "bad_signature" };
      }
    } catch { return { ok: false, reason: "bad_signature" }; }
  }
  return { ok: true, trajectory, head_digest: prev, steps: trajectory.steps.length, sealed: !!trajectory.sig };
}
