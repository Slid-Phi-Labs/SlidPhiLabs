/**
 * SPL Pay Per Suite - client SDK
 * Standing-license catalog, x402 purchase, and agent discovery for Slid Phi Labs.
 * PCC ships as a local codec; this package does not compress anything.
 */
export const STRIPE_PAYMENT_LINK =
  process.env.SPL_PPS_PAYMENT_LINK ||
  "https://www.slidphilabs.com/pay";
export const SITE_PPS =
  process.env.SPL_PPS_SITE || "https://www.slidphilabs.com/gc";
export const API_BASE =
  process.env.SPL_PPS_API || "https://www.slidphilabs.com";

export const SERVICE_NAME = "SPL Pay Per Suite";

/** Agentic x402 endpoints (machines). Humans use Stripe. */
export const X402_PRODUCTS_URL = `${API_BASE}/api/x402-products`;
export const AGENT_DISCOVERY_URL = `${API_BASE}/api/agent`;

/**
 * Discover agentic commerce rails (Stripe human + x402 agent).
 */
export async function agentDiscovery() {
  try {
    const r = await fetch(AGENT_DISCOVERY_URL);
    if (r.ok) return await r.json();
  } catch {
    /* fall through */
  }
  return {
    service: SERVICE_NAME,
    suite_ui: SITE_PPS,
    rails: {
      human: { stripe: true, ui: SITE_PPS },
      agent: { protocol: "x402", products: X402_PRODUCTS_URL },
    },
    source: "local-fallback",
  };
}

/**
 * List all standing products available for agent x402 purchase.
 */
export async function x402Catalog() {
  try {
    const r = await fetch(X402_PRODUCTS_URL);
    if (r.ok) return { ...(await r.json()), source: "api" };
  } catch {
    /* fall through */
  }
  return {
    service: "Slid Phi Labs",
    buy_product: X402_PRODUCTS_URL,
    error: "catalog unreachable",
    source: "local-fallback",
  };
}

/**
 * Probe 402 requirements for a standing product SKU (no pay).
 */
export async function x402ProductRequirements(opts = {}) {
  const sku = opts.sku || opts.product || "cddg-split";
  const r = await fetch(X402_PRODUCTS_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      sku,
      email: opts.email || "",
      note: opts.note || "",
    }),
  });
  const data = await r.json().catch(() => ({}));
  return {
    service: SERVICE_NAME,
    rail: "x402",
    kind: "standing_product",
    status: r.status,
    payment_required: r.status === 402,
    endpoint: X402_PRODUCTS_URL,
    sku,
    requirements: data,
    how:
      r.status === 402
        ? "Retry POST with X-PAYMENT. Use x402-client payFetch against X402_PRODUCTS_URL."
        : data.message || data.error || "see body",
  };
}

/**
 * Buy standing product after payment (or dev bypass).
 */
export async function x402BuyProduct(opts = {}) {
  const headers = { "Content-Type": "application/json" };
  if (opts.paymentHeader || opts.xPayment) {
    headers["X-PAYMENT"] = opts.paymentHeader || opts.xPayment;
  }
  if (opts.devBypass || process.env.X402_DEV_BYPASS === "1") {
    headers["X-PAYMENT-DEV"] = "ok";
  }
  const r = await fetch(X402_PRODUCTS_URL, {
    method: "POST",
    headers,
    body: JSON.stringify({
      sku: opts.sku || opts.product,
      email: opts.email || "",
      note: opts.note || "",
    }),
  });
  const data = await r.json().catch(() => ({}));
  if (r.status === 402) {
    const err = new Error("Payment required (x402 product)");
    err.status = 402;
    err.requirements = data;
    throw err;
  }
  if (!r.ok) {
    const err = new Error(data.error || data.detail || `x402 buy failed (${r.status})`);
    err.data = data;
    throw err;
  }
  return { ...data, service: SERVICE_NAME, rail: "x402" };
}

