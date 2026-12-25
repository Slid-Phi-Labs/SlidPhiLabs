/**
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 * POST /api/iamai/agent-check — iamai.markets paid-call wrapper.
 * Allowlist: check (CuNi exact check), warrant_verify (read-only).
 * JSON 2xx only on completed check/verify; auth/upstream failure non-2xx
 * so iamai does not settle. Secret: IAMAI_WEBHOOK_SECRET
 * (IAMAI_WEBHOOK_SECRET_PREVIOUS accepted during rotation).
 */
import { verifyIamai, dispatchIamai, ReplayCache, RateLimiter, MAX_BODY, IAMAI_PATH } from "../lib/iamai-wrapper.mjs";
import { dispatchCuni } from "../lib/cuni-calls.mjs";
import { verifyWarrant } from "../lib/warrant.mjs";

const replay = new ReplayCache();
const limiter = new RateLimiter();

function json(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

async function readRaw(req) {
  if (typeof req.body === "string") return req.body;
  if (req.body && typeof req.body === "object") return JSON.stringify(req.body);
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

export default async function handler(req, res) {
  if (req.method === "GET") {
    return json(res, 200, { ok: true, service: "iamai-agent-check", ops: ["check", "warrant_verify"], configured: Boolean(process.env.IAMAI_WEBHOOK_SECRET) });
  }
  if (req.method !== "POST") return json(res, 405, { ok: false, error: "post_only" });
  const raw = await readRaw(req);
  if (raw === null || Buffer.byteLength(raw) > MAX_BODY) return json(res, 413, { ok: false, error: "payload_too_large" });
  const url = new URL(req.url || IAMAI_PATH, "https://www.slidphilabs.com");
  const pathAndQuery = url.pathname + url.search;
  const auth = verifyIamai({
    headers: req.headers || {},
    method: "POST",
    pathAndQuery,
    rawBody: raw,
    secrets: [process.env.IAMAI_WEBHOOK_SECRET, process.env.IAMAI_WEBHOOK_SECRET_PREVIOUS],
    replay,
  });
  if (!auth.ok) return json(res, auth.status, { ok: false, error: auth.error });
  const ip = String((req.headers && (req.headers["x-forwarded-for"] || req.headers["x-real-ip"])) || req.socket?.remoteAddress || "unknown").split(",")[0].trim();
  const slot = limiter.tryAcquire(ip);
  if (!slot.ok) return json(res, 429, { ok: false, error: slot.reason });
  try {
    let payload;
    try { payload = JSON.parse(raw || "{}"); } catch { return json(res, 400, { ok: false, error: "bad_json" }); }
    const out = await dispatchIamai(payload, {
      verifyWarrantFn: verifyWarrant,
      dispatchCheck: ({ source }) => dispatchCuni("check", { source, payment: process.env.LAB_CHECK_PAYMENT || "" }),
    });
    return json(res, out.status, out.body);
  } finally {
    slot.release();
  }
}
