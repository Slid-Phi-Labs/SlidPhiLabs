/**
 * Cap exception 0.1.0 — signed, expiring, narrow-only cap raises for a warrant.
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 *
 * Token format mirrors warrant w1: cx1.<b64url payload>.<b64url HMAC-SHA256>.
 * An exception can only ADD bounded headroom for one warrant_id until exp;
 * it never widens actions/hosts. Expired/tampered/mismatched => deny.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

export const CAP_EXCEPTION_VERSION = 1;
export const MAX_EXCEPTION_TTL_SECONDS = 24 * 3600;
export const MAX_EXTRA_USD = 1000;
export const MAX_EXTRA_CALLS = 10000;

function b64url(buf) { return Buffer.from(buf).toString("base64url"); }
function text(v) { return v == null ? "" : String(v); }
function secretOf(adapters) {
  return adapters && typeof adapters.secret === "string" ? adapters.secret : "";
}
function hmac(body, secret) { return createHmac("sha256", secret).update(body).digest(); }

export function issueCapException(input = {}, adapters = {}) {
  const secret = secretOf(adapters);
  if (secret.length < 8) return { ok: false, reason: "missing_signing_secret" };
  const warrant_id = text(input.warrant_id).trim();
  const approver = text(input.approver).trim();
  if (!warrant_id) return { ok: false, reason: "missing_warrant_id" };
  if (!approver) return { ok: false, reason: "missing_approver" };
  const extra_usd = Number(input.extra_usd || 0);
  const extra_calls = Math.floor(Number(input.extra_calls || 0));
  if (!Number.isFinite(extra_usd) || extra_usd < 0 || extra_usd > MAX_EXTRA_USD) return { ok: false, reason: "bad_extra_usd" };
  if (!Number.isSafeInteger(extra_calls) || extra_calls < 0 || extra_calls > MAX_EXTRA_CALLS) return { ok: false, reason: "bad_extra_calls" };
  if (extra_usd === 0 && extra_calls === 0) return { ok: false, reason: "empty_exception" };
  const now = Math.floor((typeof adapters.nowMs === "function" ? adapters.nowMs() : Date.now()) / 1000);
  const ttl = Math.max(30, Math.min(Number(input.ttl_seconds) || 3600, MAX_EXCEPTION_TTL_SECONDS));
  const payload = {
    v: CAP_EXCEPTION_VERSION, kind: "cap_exception", warrant_id,
    extra_usd: +extra_usd.toFixed(6), extra_calls, approver: approver.slice(0, 120),
    iat: now, exp: now + ttl,
  };
  const body = b64url(JSON.stringify(payload));
  return { ok: true, token: `cx1.${body}.${b64url(hmac(body, secret))}`, exception: payload };
}

export function verifyCapException(token, { warrant_id, now } = {}, adapters = {}) {
  const secret = secretOf(adapters);
  if (secret.length < 8) return { ok: false, reason: "missing_verification_secret" };
  if (typeof token !== "string") return { ok: false, reason: "missing_cap_exception" };
  const parts = token.trim().split(".");
  if (parts.length !== 3 || parts[0] !== "cx1") return { ok: false, reason: "bad_format" };
  const [, body, sig] = parts;
  const a = Buffer.from(sig); const b = Buffer.from(b64url(hmac(body, secret)));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return { ok: false, reason: "bad_signature" };
  let payload;
  try { payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")); } catch { return { ok: false, reason: "bad_payload" }; }
  if (!payload || payload.kind !== "cap_exception" || payload.v !== CAP_EXCEPTION_VERSION) return { ok: false, reason: "bad_payload" };
  if (warrant_id && payload.warrant_id !== warrant_id) return { ok: false, reason: "warrant_mismatch", exception: payload };
  const nowS = now == null ? Math.floor(Date.now() / 1000) : Number(now);
  if (payload.exp && nowS > payload.exp) return { ok: false, reason: "cap_exception_expired", exception: payload };
  const extra_usd = Math.max(0, Math.min(Number(payload.extra_usd) || 0, MAX_EXTRA_USD));
  const extra_calls = Math.max(0, Math.min(Math.floor(Number(payload.extra_calls) || 0), MAX_EXTRA_CALLS));
  return { ok: true, exception: { ...payload, extra_usd, extra_calls } };
}

/** Effective caps for a check only — never mutates the stored warrant. */
export function effectiveCaps(warrant = {}, exception = null) {
  const ex = exception && exception.ok ? exception.exception : exception;
  return {
    remaining_usd: +(Number(warrant.remaining_usd || 0) + Number(ex?.extra_usd || 0)).toFixed(6),
    remaining_calls: Math.floor(Number(warrant.remaining_calls || 0)) + Math.floor(Number(ex?.extra_calls || 0)),
    cap_exception_applied: !!ex,
  };
}
