import { randomUUID } from "node:crypto";
import {
  issueIdentity,
  verifyIdentity as verifyIdentityRaw,
} from "../../../identity/ed25519.mjs";

/**
 * @slidphi/rider-api — package surface for the lab Ed25519 identity issuer.
 *
 * Correctness contract:
 * - `issueIdentity({ agent_id, ttl_seconds = 900 })` returns
 *   `{ body, sig, public_key }`, all base64url strings, from a fresh keypair
 *   on every call. The public key travels inside the token, so verification
 *   proves integrity and expiry only — never that a trusted issuer minted it.
 * - `verifyIdentity(token)` returns `{ ok: true, claims }` or
 *   `{ ok: false, reason: "bad_signature" | "expired" }` for well-formed
 *   tokens. Malformed tokens may throw; use {@link verifyIdentitySafe} at
 *   trust boundaries.
 * - `verifyIdentitySafe(token, options)` never throws: malformed input is
 *   `{ ok: false, reason: "malformed" }`. Expired or tampered tokens are
 *   discarded and re-issued — they are never repaired.
 *
 * @typedef {Object} IdentityToken
 * @property {string} body Base64url JSON claims (`agent_id`, `exp`, `alg`).
 * @property {string} sig Base64url Ed25519 signature over `body`.
 * @property {string} public_key Base64url SPKI DER public key.
 *
 * @typedef {Object} VerifyReceipt
 * @property {string} correlation_id Caller-supplied or generated id.
 * @property {string} fn Always `verifyIdentity` for the safe wrapper.
 * @property {boolean} ok Verification outcome.
 * @property {number} duration_ms Wall time for verification.
 * @property {string} [reason] Failure reason when `ok` is false. Token
 * fields are never copied into a receipt.
 */

export { issueIdentity };

/** Original verifier: may throw on malformed tokens (see contract above). */
export const verifyIdentity = verifyIdentityRaw;

/**
 * Verify an identity token at a trust boundary without throwing.
 *
 * @param {IdentityToken} token Token previously returned by issueIdentity.
 * @param {Object} [options]
 * @param {string} [options.correlation_id] Id stamped on the receipt.
 * @param {(receipt: VerifyReceipt) => void} [options.onReceipt] Optional
 * receipt sink for the caller's structured log.
 * @returns {{ ok: boolean, claims?: Object, reason?: string, receipt: VerifyReceipt }}
 */
export function verifyIdentitySafe(token, options = {}) {
  const correlation_id = options.correlation_id || randomUUID();
  const started = performance.now();
  const finish = (result) => {
    const receipt = {
      correlation_id,
      fn: "verifyIdentity",
      ok: result.ok,
      duration_ms: Math.round((performance.now() - started) * 1000) / 1000,
    };
    if (!result.ok) receipt.reason = result.reason;
    if (typeof options.onReceipt === "function") options.onReceipt(receipt);
    return { ...result, receipt };
  };
  try {
    return finish(verifyIdentityRaw(token));
  } catch {
    return finish({ ok: false, reason: "malformed" });
  }
}
