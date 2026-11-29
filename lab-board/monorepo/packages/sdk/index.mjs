import { randomUUID } from "node:crypto";

/**
 * @slidphi/sdk — one entry point for the lab identity issuer and the CuNi
 * silent-error rules. This module is a facade: no I/O, no network, no
 * persisted state, and no logging unless a caller supplies `onReceipt`
 * to {@link observeCall}.
 *
 * @typedef {Object} IdentityToken
 * @property {string} body Base64url JSON claims (`agent_id`, `exp`, `alg`).
 * @property {string} sig Base64url Ed25519 signature over `body`.
 * @property {string} public_key Base64url SPKI DER public key.
 *
 * @typedef {Object} VerifyResult
 * @property {boolean} ok Whether signature and expiry checks passed.
 * @property {Object} [claims] Decoded claims when `ok` is true.
 * @property {string} [reason] `bad_signature` or `expired` when not ok.
 *
 * @typedef {Object} SilentFinding
 * @property {string} rule Rule id, e.g. `money-float`.
 * @property {string} detail Human-readable explanation of the finding.
 *
 * @typedef {Object} CallReceipt
 * @property {string} correlation_id Caller-supplied or generated id.
 * @property {string} fn Logical operation name supplied by the caller.
 * @property {boolean} ok Whether the wrapped call returned normally.
 * @property {number} duration_ms Wall time for the wrapped call.
 * @property {string} [error] Error message when `ok` is false. Arguments,
 * tokens, and source text are never copied into a receipt.
 */

export { issueIdentity, verifyIdentity } from "../../../identity/ed25519.mjs";
export { silentErrors } from "../../../cuni/silent-rules.mjs";

/**
 * Wrap one synchronous SDK call with a caller-owned observability receipt.
 * The SDK stays silent by default: nothing is logged unless `onReceipt`
 * is supplied, and receipts never contain arguments, tokens, or source.
 *
 * @param {string} name Logical operation name, e.g. `verifyIdentity`.
 * @param {() => any} fn Synchronous call to execute exactly once.
 * @param {Object} [options]
 * @param {string} [options.correlation_id] Correlation id to stamp; a
 * random UUID is generated when omitted.
 * @param {(receipt: CallReceipt) => void} [options.onReceipt] Optional sink.
 * @returns {{ value: any, receipt: CallReceipt }} The call value + receipt.
 */
export function observeCall(name, fn, options = {}) {
  if (typeof name !== "string" || name.length === 0) {
    throw new TypeError("observeCall: name must be a non-empty string");
  }
  if (typeof fn !== "function") {
    throw new TypeError("observeCall: fn must be a function");
  }
  const correlation_id = options.correlation_id || randomUUID();
  const started = performance.now();
  const finish = (receipt) => {
    if (typeof options.onReceipt === "function") options.onReceipt(receipt);
    return receipt;
  };
  try {
    const value = fn();
    const receipt = finish({
      correlation_id,
      fn: name,
      ok: true,
      duration_ms: Math.round((performance.now() - started) * 1000) / 1000,
    });
    return { value, receipt };
  } catch (error) {
    finish({
      correlation_id,
      fn: name,
      ok: false,
      duration_ms: Math.round((performance.now() - started) * 1000) / 1000,
      error: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }
}
