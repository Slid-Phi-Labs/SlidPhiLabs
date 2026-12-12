/**
 * Verified-credential check for Sentinel-Gate protected paths (H4).
 * A credential counts only when it is cryptographically verified:
 *   - owner token (SPL_OWNER_TOKEN, timing-safe, see owner-gratis.mjs), or
 *   - a valid x402 claim (spl1.... HMAC, see claim-seat.mjs), or
 *   - a verified Rider ES256 JWT (signature + expiry + audience + issuer,
 *     see rider-jwt.mjs).
 * A non-empty header with none of these is NOT a credential: it fails with
 * rider_credential_unverified. A present-but-invalid claim/JWT fails
 * closed instead of falling through to a weaker lane.
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 */
import { seatFromClaimHeader } from "./claim-seat.mjs";
import { isOwnerRequest } from "./owner-gratis.mjs";
import {
  fetchRiderJwks,
  jwksFromEnv,
  riderJwtConfig,
  riderTokenFromHeaders,
  verifyRiderJwt,
} from "./rider-jwt.mjs";

export async function verifyProtectedCredential(
  headers,
  { env = process.env, fetchImpl = globalThis.fetch, jwks: jwksOpt, nowSec, audience, issuer } = {}
) {
  const req = { headers: headers || {} };
  if (isOwnerRequest(req, env)) return { ok: true, via: "owner" };
  const claim = seatFromClaimHeader(req);
  if (claim.ok) {
    return { ok: true, via: "claim", sku: claim.sku, seatId: claim.seatId, payload: claim.payload };
  }
  if (claim.tokenPresent) {
    return { ok: false, reason: claim.reason || "claim_invalid" };
  }
  const token = riderTokenFromHeaders(headers);
  if (!token) return { ok: false, reason: "rider_credential_required" };
  const cfg = riderJwtConfig(env);
  const aud = audience !== undefined ? audience : cfg.audience;
  const iss = issuer !== undefined ? issuer : cfg.issuer;
  let jwks = jwksOpt !== undefined ? jwksOpt : jwksFromEnv(env);
  if (!jwks) {
    const fetched = await fetchRiderJwks({ fetchImpl, url: cfg.jwksUrl });
    if (!fetched.ok) return { ok: false, reason: fetched.reason, status: 503 };
    jwks = fetched.jwks;
  }
  const v = verifyRiderJwt(token, { jwks, audience: aud, issuer: iss, ...(nowSec !== undefined ? { nowSec } : {}) });
  if (!v.ok) {
    const status =
      v.reason === "audience_unconfigured" || v.reason === "issuer_unconfigured" || v.reason === "rider_jwks_unconfigured"
        ? 503
        : 401;
    return { ok: false, reason: v.reason, status };
  }
  return { ok: true, via: "rider", agentId: v.agentId, payload: v.payload };
}
