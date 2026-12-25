/**
 * iamai.markets wrapper core — POST /api/iamai/agent-check
 * Verifies X-Iamai-Signature HMAC-SHA256 over
 *   timestamp.call_id.method.path_and_query.body
 * 300s freshness, timing-safe compare, replay call-id cache,
 * 64KB cap, rate/concurrency caps, allowlist check + warrant_verify only.
 * Never logs warrant tokens or source (hashes only, and only on request).
 */
import { createHmac, timingSafeEqual, createHash } from "node:crypto";

export const IAMAI_PATH = "/api/iamai/agent-check";
export const MAX_BODY = 64 * 1024;
export const FRESHNESS_S = 300;

export function signIamai(secret, { timestamp, callId, method = "POST", pathAndQuery = IAMAI_PATH, body = "" }) {
  return createHmac("sha256", secret)
    .update(`${timestamp}.${callId}.${method}.${pathAndQuery}.${body}`)
    .digest("hex");
}

function safeEqualHex(a, b) {
  const ba = Buffer.from(String(a || ""), "utf8");
  const bb = Buffer.from(String(b || ""), "utf8");
  if (ba.length !== bb.length || ba.length === 0) return false;
  return timingSafeEqual(ba, bb);
}

export class ReplayCache {
  constructor({ ttlMs = 600_000, max = 10_000 } = {}) {
    this.ttlMs = ttlMs; this.max = max; this.map = new Map();
  }
  checkAndAdd(callId, now = Date.now()) {
    for (const [k, exp] of this.map) if (exp <= now) this.map.delete(k);
    if (this.map.has(callId)) return false;
    if (this.map.size >= this.max) {
      const first = this.map.keys().next().value;
      this.map.delete(first);
    }
    this.map.set(callId, now + this.ttlMs);
    return true;
  }
}

export class RateLimiter {
  constructor({ windowMs = 60_000, max = 60, concurrency = 4 } = {}) {
    this.windowMs = windowMs; this.max = max; this.concurrency = concurrency;
    this.hits = new Map(); this.inflight = 0;
  }
  tryAcquire(key, now = Date.now()) {
    if (this.inflight >= this.concurrency) return { ok: false, reason: "concurrency_limit" };
    const arr = (this.hits.get(key) || []).filter((t) => now - t < this.windowMs);
    if (arr.length >= this.max) { this.hits.set(key, arr); return { ok: false, reason: "rate_limit" }; }
    arr.push(now); this.hits.set(key, arr); this.inflight += 1;
    return { ok: true, release: () => { this.inflight = Math.max(0, this.inflight - 1); } };
  }
}

export function verifyIamai({ headers = {}, method = "POST", pathAndQuery = IAMAI_PATH, rawBody = "", secrets = [], now = Date.now(), replay }) {
  const get = (n) => headers[n] || headers[n.toLowerCase()] || "";
  const signature = String(get("x-iamai-signature") || "").trim().toLowerCase().replace(/^sha256=/, "");
  const timestamp = String(get("x-iamai-timestamp") || "").trim();
  const callId = String(get("x-iamai-call-id") || get("x-iamai-callid") || "").trim();
  if (!secrets.filter(Boolean).length) return { ok: false, status: 503, error: "iamai_not_configured" };
  if (!signature || !timestamp || !callId) return { ok: false, status: 401, error: "missing_signature_headers" };
  if (callId.length > 200) return { ok: false, status: 400, error: "bad_call_id" };
  const ts = Number(timestamp);
  if (!Number.isFinite(ts)) return { ok: false, status: 401, error: "bad_timestamp" };
  const tsMs = ts > 1e12 ? ts : ts * 1000;
  if (Math.abs(now - tsMs) > FRESHNESS_S * 1000) return { ok: false, status: 401, error: "stale_timestamp" };
  const matched = secrets.filter(Boolean).some((secret) =>
    safeEqualHex(signature, signIamai(secret, { timestamp, callId, method, pathAndQuery, body: rawBody })));
  if (!matched) return { ok: false, status: 401, error: "bad_signature" };
  if (replay && !replay.checkAndAdd(callId, now)) return { ok: false, status: 409, error: "replay_call_id" };
  return { ok: true, callId };
}

export function hashOnly(value) {
  return createHash("sha256").update(String(value || "")).digest("hex");
}

export async function dispatchIamai(payload, { dispatchCheck, verifyWarrantFn, timeoutMs = 10_000 } = {}) {
  const op = payload && payload.op;
  if (op !== "check" && op !== "warrant_verify") {
    return { status: 400, body: { ok: false, error: "op_not_allowlisted", allowlist: ["check", "warrant_verify"] } };
  }
  if (op === "warrant_verify") {
    if (typeof payload.warrant !== "string" || !payload.warrant) {
      return { status: 400, body: { ok: false, op, error: "missing_warrant" } };
    }
    if (payload.usd !== undefined && (!Number.isFinite(Number(payload.usd)) || Number(payload.usd) < 0)) {
      return { status: 400, body: { ok: false, op, error: "bad_usd" } };
    }
    const out = verifyWarrantFn(payload.warrant, {
      host: payload.host ? String(payload.host) : undefined,
      action: payload.action ? String(payload.action) : undefined,
      usd: payload.usd === undefined ? undefined : Number(payload.usd),
    });
    // Completed verify (valid or invalid) is a 2xx result; token never echoed.
    return out && out.ok
      ? { status: 200, body: { ok: true, op, valid: true, warrant: out.warrant } }
      : { status: 200, body: { ok: true, op, valid: false, reason: (out && out.reason) || "invalid" } };
  }
  // op === check
  if (typeof payload.source !== "string" || !payload.source) {
    return { status: 400, body: { ok: false, op, error: "missing_source" } };
  }
  let result;
  try {
    result = await Promise.race([
      dispatchCheck({ source: payload.source }),
      new Promise((_, reject) => setTimeout(() => reject(new Error("upstream_timeout")), timeoutMs)),
    ]);
  } catch (e) {
    return { status: 502, body: { ok: false, op, error: e.message === "upstream_timeout" ? "upstream_timeout" : "upstream_failure" } };
  }
  const status = result && Number(result.status);
  if (status && (status < 200 || status >= 300)) {
    return { status: 502, body: { ok: false, op, error: "upstream_failure", upstream_status: status } };
  }
  const { status: _s, store: _store, ...rest } = result || {};
  return { status: 200, body: { ok: true, op, ...rest } };
}
