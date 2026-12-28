/**
 * Tiny in-process fixed-window rate limiter for unauthenticated routes
 * (security review Dec 12, 2026: M2, M4, M7, M9). No storage, no PII on
 * disk: counts live in a Map keyed by an opaque caller key and expire
 * with the window. Single-process only — a second host instance keeps its
 * own counts, so limits are per-instance, not global. That is the
 * documented bound; a shared store is an owner decision.
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 */

/** Caller IP, trusting only proxy-set headers (same order as cleanIp in
 * usage-meter.mjs): Fly-Client-IP, then the LAST X-Forwarded-For entry
 * (the hop our proxy appended), then the socket peer. The first XFF
 * entry and X-Real-IP are client-controlled and never used. */
export function clientIp(req) {
  const h = (req && req.headers) || {};
  const first = (v) => String(Array.isArray(v) ? v[0] : v || "").trim().split(",")[0].trim();
  const fly = first(h["fly-client-ip"]);
  if (fly) return fly.slice(0, 100);
  const xff = String(Array.isArray(h["x-forwarded-for"]) ? h["x-forwarded-for"].join(",") : h["x-forwarded-for"] || "")
    .split(",").map((s) => s.trim()).filter(Boolean);
  if (xff.length) return xff[xff.length - 1].slice(0, 100);
  const sock = String((req && req.socket && req.socket.remoteAddress) || "").trim();
  return sock ? sock.slice(0, 100) : "unknown";
}

export function createRateLimiter({ limit, windowMs, maxKeys = 10000 } = {}) {
  const max = Number.isSafeInteger(limit) && limit > 0 ? limit : 10;
  const win = Number.isSafeInteger(windowMs) && windowMs > 0 ? windowMs : 60_000;
  const buckets = new Map();
  function prune(now) {
    if (buckets.size <= maxKeys) return;
    for (const [k, b] of buckets) {
      if (now - b.t0 >= win) buckets.delete(k);
    }
    if (buckets.size > maxKeys) {
      // Still over: drop the oldest windows first.
      const entries = [...buckets.entries()].sort((a, b) => a[1].t0 - b[1].t0);
      for (const [k] of entries.slice(0, buckets.size - maxKeys)) buckets.delete(k);
    }
  }
  return {
    /** @returns {{ok:boolean, remaining:number, retryAfterMs:number}} */
    check(key, nowMs = Date.now()) {
      const k = String(key || "unknown");
      let b = buckets.get(k);
      if (!b || nowMs - b.t0 >= win) {
        b = { n: 0, t0: nowMs };
        buckets.set(k, b);
      }
      b.n += 1;
      prune(nowMs);
      if (b.n > max) {
        return { ok: false, remaining: 0, retryAfterMs: win - (nowMs - b.t0) };
      }
      return { ok: true, remaining: max - b.n, retryAfterMs: 0 };
    },
    reset() { buckets.clear(); },
    _size() { return buckets.size; },
  };
}
