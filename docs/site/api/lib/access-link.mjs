/**
 * Short-lived signed access links for /api/access-verify (Stripe rail).
 * Security review Dec 12, 2026, finding C1: a bare Stripe checkout
 * session id (`cs_...`) was treated as a bearer secret that returns the
 * buyer's email + deliverables, and session ids were enumerable via the
 * open /api/ops ledger. A session id is not a secret: it appears in
 * success URLs, referrers and logs. This module mints HMAC-signed,
 * expiry-bound links bound to one session id, so possession of a link
 * proves the server verified the payment and minted it — and the link
 * stops working minutes later, while a session id never expires.
 *
 * Token: `splx1.<base64url(payload)>.<base64url(hmac-sha256)>`, payload
 * `{ v: 1, sid, exp }`. Secret: ACCESS_LINK_SECRET only — no fallback
 * to any other key (a silent fallback would reintroduce the flaw this
 * fixes). When unset, minting fails closed and bare-session responses
 * stay email-redacted. Default TTL 900s, overridable via
 * ACCESS_LINK_TTL_SEC. Pure apart from the clock; env injectable.
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 */
import crypto from "node:crypto";

export const ACCESS_LINK_SECRET_ENV = "ACCESS_LINK_SECRET";
export const ACCESS_LINK_TTL_ENV = "ACCESS_LINK_TTL_SEC";
export const DEFAULT_ACCESS_LINK_TTL_SEC = 900;

export function accessLinkTtlSec(env = process.env) {
  const n = Math.floor(Number(env && env[ACCESS_LINK_TTL_ENV]));
  return Number.isSafeInteger(n) && n > 0 ? n : DEFAULT_ACCESS_LINK_TTL_SEC;
}

function b64url(buf) {
  return Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function hmac(secret, body) {
  return b64url(crypto.createHmac("sha256", secret).update(body).digest());
}

/** Mint a signed link for one session id. Fails closed when the secret is unset. */
export function signAccessLink(sessionId, { env = process.env, nowSec } = {}) {
  const secret = env && typeof env[ACCESS_LINK_SECRET_ENV] === "string" ? env[ACCESS_LINK_SECRET_ENV] : "";
  if (!secret) return { ok: false, error: "access_link_secret_missing" };
  const sid = String(sessionId || "").trim();
  if (!sid.startsWith("cs_")) return { ok: false, error: "bad_session_id" };
  const now = Number.isSafeInteger(nowSec) ? nowSec : Math.floor(Date.now() / 1000);
  const payload = { v: 1, sid, exp: now + accessLinkTtlSec(env) };
  const body = b64url(JSON.stringify(payload));
  const token = `splx1.${body}.${hmac(secret, body)}`;
  return { ok: true, token, payload, expires_at: new Date(payload.exp * 1000).toISOString() };
}

/**
 * Verify a token against one session id. Fails closed on missing secret,
 * malformed token, bad signature, expiry, or a session-id mismatch.
 */
export function verifyAccessLink(token, sessionId, { env = process.env, nowSec } = {}) {
  const secret = env && typeof env[ACCESS_LINK_SECRET_ENV] === "string" ? env[ACCESS_LINK_SECRET_ENV] : "";
  if (!secret) return { ok: false, error: "access_link_secret_missing" };
  const parts = String(token || "").trim().split(".");
  if (parts.length !== 3 || parts[0] !== "splx1") return { ok: false, error: "access_link_malformed" };
  const [, body, sig] = parts;
  const expect = hmac(secret, body);
  const a = Buffer.from(sig);
  const b = Buffer.from(expect);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, error: "access_link_bad_sig" };
  }
  let payload;
  try {
    payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return { ok: false, error: "access_link_bad_payload" };
  }
  if (!payload || payload.v !== 1 || typeof payload.sid !== "string" || !Number.isSafeInteger(payload.exp)) {
    return { ok: false, error: "access_link_bad_payload" };
  }
  const now = Number.isSafeInteger(nowSec) ? nowSec : Math.floor(Date.now() / 1000);
  if (now > payload.exp) return { ok: false, error: "access_link_expired" };
  if (payload.sid !== String(sessionId || "").trim()) {
    return { ok: false, error: "access_link_session_mismatch" };
  }
  return { ok: true, payload };
}
