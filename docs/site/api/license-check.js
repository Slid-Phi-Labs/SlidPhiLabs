/**
 * POST /api/license-check
 * LicenseBox remote check. Returns { active, period_end } from Stripe subscriptions.
 * Body: { project_id?, email?, customer?, subscription? }
 * Never logs full Stripe objects.
 *
 * M2 (security review Dec 12, 2026): this endpoint took any email and
 * answered whether it is a paying subscriber, with up to 11 Stripe
 * calls per request and no rate limit — an enumeration + API-abuse
 * hole. Now: per-IP rate limit (10/min), a 5-minute result cache, and
 * a hard bound of 5 Stripe calls per uncached request (customers
 * capped at 2, active/trialing checked with limit=1 each). No auth
 * token was added: no in-repo caller exists and LicenseBox clients
 * have no credential to present, so a token gate would break every
 * licensed install without a documented credential scheme; the
 * rate limit + bound + cache is the least-breakage equivalent.
 */
import { createRateLimiter, clientIp } from "./lib/rate-limit.mjs";

const STRIPE = "https://api.stripe.com/v1";

// 10 lookups per minute per IP. License checks are infrequent (app
// start / license refresh), so this does not bind legitimate use.
const limiter = createRateLimiter({ limit: 10, windowMs: 60_000 });
export function resetLicenseRateLimit() { limiter.reset(); }

const CACHE_TTL_MS = 5 * 60_000;
const lookupCache = new Map();
export function clearLicenseLookupCache() { lookupCache.clear(); }

function json(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS, GET");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.end(JSON.stringify(body));
}

function key() {
  return (process.env.STRIPE_SECRET_KEY || process.env.STRIPE_RESTRICTED_KEY || "").trim();
}

async function stripeGet(path, fetchImpl = fetch) {
  const k = key();
  if (!k) return { error: "no_stripe_key" };
  const cached = lookupCache.get(path);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.data;
  const r = await fetchImpl(STRIPE + path, {
    headers: { Authorization: `Bearer ${k}` },
    signal: AbortSignal.timeout(15000),
  });
  const data = await r.json();
  lookupCache.set(path, { at: Date.now(), data });
  if (lookupCache.size > 1000) {
    for (const [p, row] of lookupCache) {
      if (Date.now() - row.at >= CACHE_TTL_MS) lookupCache.delete(p);
    }
  }
  return data;
}

function periodEnd(sub) {
  const t = sub?.current_period_end || sub?.items?.data?.[0]?.current_period_end;
  return typeof t === "number" ? t : null;
}

function isActive(sub) {
  const st = String(sub?.status || "");
  return st === "active" || st === "trialing";
}

/** One bounded live-subscription check for a customer: at most 2 Stripe
 * calls (active, then trialing, limit=1 each). Returns the live sub or null. */
async function liveSubscriptionForCustomer(customerId) {
  for (const status of ["active", "trialing"]) {
    const list = await stripeGet(
      `/subscriptions?customer=${encodeURIComponent(customerId)}&status=${status}&limit=1`
    );
    const live = (list.data || []).find(isActive);
    if (live) return live;
  }
  return null;
}

export default async function handler(req, res) {
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS, GET");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    return res.end();
  }

  if (req.method === "GET") {
    return json(res, 200, {
      service: "license-check",
      post: { body: { email: "you@example.com" }, returns: { active: "bool", period_end: "unix|null" } },
    });
  }

  if (req.method !== "POST") {
    return json(res, 405, { error: "method_not_allowed", active: false });
  }

  const rl = limiter.check(clientIp(req));
  if (!rl.ok) {
    res.setHeader("Retry-After", String(Math.ceil(rl.retryAfterMs / 1000)));
    return json(res, 429, { error: "rate_limited", active: false, period_end: null });
  }

  if (!key()) {
    return json(res, 503, { error: "stripe_unconfigured", active: false, period_end: null });
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      body = {};
    }
  }
  body = body || {};

  try {
    if (body.subscription) {
      // Stripe subscription ids only — anything else is not looked up.
      const subId = String(body.subscription);
      if (!/^sub_[A-Za-z0-9]+$/.test(subId)) {
        return json(res, 200, { active: false, period_end: null });
      }
      const sub = await stripeGet(`/subscriptions/${encodeURIComponent(subId)}`);
      if (sub?.id) {
        return json(res, 200, { active: isActive(sub), period_end: periodEnd(sub), status: sub.status });
      }
      return json(res, 200, { active: false, period_end: null });
    }
    if (body.customer) {
      const custId = String(body.customer);
      if (!/^cus_[A-Za-z0-9]+$/.test(custId)) {
        return json(res, 200, { active: false, period_end: null });
      }
      const live = await liveSubscriptionForCustomer(custId);
      if (live) return json(res, 200, { active: true, period_end: periodEnd(live), status: live.status });
      return json(res, 200, { active: false, period_end: null });
    }
    const email = String(body.email || "").trim().toLowerCase();
    if (email && email.includes("@")) {
      // At most 2 customers, at most 2 calls each: <= 5 Stripe calls.
      const cust = await stripeGet(`/customers?email=${encodeURIComponent(email)}&limit=2`);
      for (const c of cust.data || []) {
        const live = await liveSubscriptionForCustomer(c.id);
        if (live) return json(res, 200, { active: true, period_end: periodEnd(live), status: live.status });
      }
      return json(res, 200, { active: false, period_end: null });
    }
    return json(res, 200, { active: false, period_end: null, hint: "pass email, customer, or subscription" });
  } catch (e) {
    return json(res, 200, { active: false, period_end: null, error: "check_failed" });
  }
}
