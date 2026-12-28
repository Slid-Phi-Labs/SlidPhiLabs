/**
 * Admin-token gate for operator-only routes (/api/ops, /api/runs).
 * Security review Dec 12, 2026, finding C1: those routes were open to
 * anyone and returned the sales ledger (which stores Stripe checkout
 * session ids) plus audit packs. Fail closed: when OPS_ADMIN_TOKEN is
 * unset every non-OPTIONS request is refused — there is no in-repo
 * browser caller of these routes, so fail-closed cannot lock the owner
 * out of a live view; the owner sets the token as a host secret.
 * Never invent a default token. Comparison is timing-safe.
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 */
import { timingSafeEqual } from "node:crypto";

export const OPS_ADMIN_TOKEN_ENV = "OPS_ADMIN_TOKEN";

/** Token presented by the caller: `Authorization: Bearer <token>` or `X-Ops-Admin-Token: <token>`. Query params are never accepted (they leak into logs). */
export function presentedAdminToken(req) {
  const h = (req && req.headers) || {};
  const auth = h.authorization || h.Authorization || "";
  const m = /^Bearer\s+(.+)$/i.exec(String(auth).trim());
  if (m) return m[1].trim();
  const x = h["x-ops-admin-token"] || h["X-Ops-Admin-Token"] || "";
  return String(x).trim();
}

function safeEqual(a, b) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

/**
 * @returns {{ ok: true } | { ok: false, status: number, error: string }}
 * `admin_token_not_configured` (503) when the env token is unset;
 * `unauthorized` (401) when the presented token does not match.
 */
export function requireAdminToken(req, env = process.env) {
  const want = env && typeof env[OPS_ADMIN_TOKEN_ENV] === "string" ? env[OPS_ADMIN_TOKEN_ENV] : "";
  if (!want) return { ok: false, status: 503, error: "admin_token_not_configured" };
  const got = presentedAdminToken(req);
  if (!got || !safeEqual(got, want)) return { ok: false, status: 401, error: "unauthorized" };
  return { ok: true };
}
