/**
 * Verified paid-seat resolution (H5, security review Dec 12, 2026).
 * A paid seat is NEVER taken from a bare incoming header: X-SPL-Seat /
 * X-SPL-Seat-Id / X-SPL-SKU headers sent by a caller prove nothing.
 * A seat counts only when it is verified one of two ways:
 *   - claim: a valid x402 claim token (spl1...., HMAC + expiry) whose
 *     payload carries the sku, via seatFromClaimHeader; or
 *   - hmac: sku + seat id + an HMAC-SHA256 signature over "sku:seatId"
 *     under SPL_SEAT_SECRET (the existing signSeat check in
 *     spl-box-gate.js), timing-safe compared.
 * server.mjs additionally strips incoming seat headers at the boundary,
 * so a spoofed header never reaches a handler through the live server;
 * this module is the handler-level check for direct (Vercel-style)
 * invocation. The owner-token (x-spl-owner-token) and box headers are
 * NOT seat headers and are not stripped or read here.
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { seatFromClaimHeader } from "./claim-seat.mjs";
import { signSeat } from "./spl-box-gate.js";

export const SEAT_HEADER_NAMES = ["x-spl-seat", "x-spl-sku", "x-spl-seat-id", "x-spl-seat-sig"];

/** Remove incoming seat headers from a headers object (mutates, returns it). */
export function stripSeatHeaders(headers) {
  if (!headers || typeof headers !== "object") return headers;
  for (const name of SEAT_HEADER_NAMES) {
    delete headers[name];
    const found = Object.keys(headers).find((k) => k.toLowerCase() === name);
    if (found) delete headers[found];
  }
  return headers;
}

function readHeader(headers, name) {
  const direct = headers[name];
  if (direct !== undefined) return String(direct);
  const found = Object.keys(headers).find((k) => k.toLowerCase() === name);
  return found ? String(headers[found]) : "";
}

function safeEqual(a, b) {
  const ab = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return ab.length === bb.length && ab.length > 0 && timingSafeEqual(ab, bb);
}

/**
 * @returns {{ok:true, sku, seatId, via:'claim'|'hmac', payload?} | {ok:false, reason}}
 */
export function verifiedSeat(req, opts = {}) {
  const headers = (req && req.headers) || {};
  const claim = seatFromClaimHeader(req);
  if (claim.ok) {
    return { ok: true, sku: String(claim.sku).toLowerCase(), seatId: claim.seatId, via: "claim", payload: claim.payload };
  }
  const sku = readHeader(headers, "x-spl-seat") || readHeader(headers, "x-spl-sku");
  const seatId = readHeader(headers, "x-spl-seat-id");
  const sig = readHeader(headers, "x-spl-seat-sig");
  const skuNorm = sku.trim().toLowerCase();
  if (skuNorm && seatId.trim() && sig.trim()) {
    // signSeat reads SPL_SEAT_SECRET/X402_CLAIM_SECRET from env; an
    // opts.seatSecret override exists for tests that cannot set env.
    let want = "";
    if (opts && typeof opts.seatSecret === "string" && opts.seatSecret) {
      want = createHmac("sha256", opts.seatSecret).update(`${skuNorm}:${seatId.trim()}`).digest("hex");
    } else {
      want = signSeat(skuNorm, seatId.trim());
    }
    if (want && safeEqual(sig.trim(), want)) {
      return { ok: true, sku: skuNorm, seatId: seatId.trim(), via: "hmac" };
    }
  }
  return { ok: false, reason: claim.tokenPresent ? claim.reason || "claim_invalid" : "no_verified_seat" };
}

/** SKUs whose verified seat includes Warrant (paid) rights. */
export const WARRANT_INCLUDED_SKUS = new Set([
  "warrant-addon",
  "warrant-addon-year",
  "warrant-month",
  "warrant-year",
  "rider-team",
  "rider-team-year",
  "rider-fleet",
  "rider-fleet-year",
  "rider-bundle",
  "rider-crew",
  "rider-shop",
  "lab-pass",
]);

export function isWarrantPaidSku(sku) {
  const s = String(sku || "").toLowerCase();
  return s.startsWith("warrant") || WARRANT_INCLUDED_SKUS.has(s);
}
