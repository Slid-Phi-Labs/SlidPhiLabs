import { createPublicKey, generateKeyPairSync, sign, verify } from "node:crypto";

/**
 * Ed25519 agent identity issuer/verifier for the lab.
 *
 * Contract (pinned by ed25519.test.mjs):
 * - `issueIdentity({ agent_id, ttl_seconds = 900 })` requires a non-empty
 *   string `agent_id` and a finite `ttl_seconds` (negative is allowed so
 *   tests can mint already-expired tokens). It returns
 *   `{ body, sig, public_key }`, all base64url strings. The private key is
 *   ephemeral: generated per call and never returned, stored, or logged.
 * - Tokens are self-issued: the verifying public key travels inside the
 *   token. Verification therefore proves signature integrity and expiry
 *   only — never trusted issuance, identity ownership, revocation status,
 *   or authorization. Gates belong to callers and the ledger layer.
 * - `verifyIdentity(token)` fails closed and never throws on bad input:
 *   malformed tokens, bad signatures, and expired tokens all return
 *   `{ ok: false, reason }`. Claims are parsed only after the signature
 *   verifies, and must carry a non-empty `agent_id`, `alg: "Ed25519"`,
 *   and a finite numeric `exp`.
 *
 * @typedef {Object} IdentityToken
 * @property {string} body Base64url JSON claims.
 * @property {string} sig Base64url Ed25519 signature over `body`.
 * @property {string} public_key Base64url SPKI DER public key.
 *
 * @typedef {Object} VerifyResult
 * @property {boolean} ok Whether signature, claims shape, and expiry pass.
 * @property {Object} [claims] Verified claims when `ok` is true.
 * @property {string} [reason] `bad_signature`, `expired`, or `malformed`.
 */

/**
 * Issue a short-lived, self-signed Ed25519 identity token.
 * @param {{ agent_id: string, ttl_seconds?: number }} input
 * @returns {IdentityToken}
 * @throws {TypeError} On a missing/empty `agent_id` or non-finite TTL.
 */
export function issueIdentity({ agent_id, ttl_seconds = 900 } = {}) {
  if (typeof agent_id !== "string" || agent_id.trim() === "") {
    throw new TypeError("issueIdentity: agent_id must be a non-empty string");
  }
  if (!Number.isFinite(ttl_seconds)) {
    throw new TypeError("issueIdentity: ttl_seconds must be a finite number");
  }
  const { publicKey, privateKey } = generateKeyPairSync("ed25519");
  const exp = Math.floor(Date.now() / 1000) + ttl_seconds;
  const body = Buffer.from(JSON.stringify({ agent_id, exp, alg: "Ed25519" }));
  const sig = sign(null, body, privateKey);
  return {
    body: body.toString("base64url"),
    sig: sig.toString("base64url"),
    public_key: publicKey.export({ type: "spki", format: "der" }).toString("base64url"),
  };
}

/** Shape-check untrusted token fields before any crypto work. */
function isTokenShape(token) {
  return (
    token !== null &&
    typeof token === "object" &&
    typeof token.body === "string" && token.body.length > 0 &&
    typeof token.sig === "string" && token.sig.length > 0 &&
    typeof token.public_key === "string" && token.public_key.length > 0
  );
}

/**
 * Verify an identity token. Never throws on malformed input.
 * @param {IdentityToken} token
 * @returns {VerifyResult}
 */
export function verifyIdentity(token) {
  if (!isTokenShape(token)) return { ok: false, reason: "malformed" };
  let body;
  let ok;
  try {
    body = Buffer.from(token.body, "base64url");
    const key = createPublicKey({
      key: Buffer.from(token.public_key, "base64url"),
      type: "spki",
      format: "der",
    });
    ok = verify(null, body, key, Buffer.from(token.sig, "base64url"));
  } catch {
    return { ok: false, reason: "malformed" };
  }
  if (!ok) return { ok: false, reason: "bad_signature" };
  let claims;
  try {
    claims = JSON.parse(body.toString());
  } catch {
    return { ok: false, reason: "malformed" };
  }
  if (
    claims === null ||
    typeof claims !== "object" ||
    typeof claims.agent_id !== "string" ||
    claims.agent_id.trim() === "" ||
    claims.alg !== "Ed25519" ||
    !Number.isFinite(claims.exp)
  ) {
    return { ok: false, reason: "malformed" };
  }
  if (claims.exp < Math.floor(Date.now() / 1000)) return { ok: false, reason: "expired" };
  return { ok: true, claims };
}
