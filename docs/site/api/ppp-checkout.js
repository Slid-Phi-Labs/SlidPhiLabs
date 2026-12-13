/**
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 * PPP checkout - POST /api/ppp-checkout
 * First 1 GB free once per address (lifetime). Then $0.25/GB (bulk $0.20/GB), min $0.25 -> Stripe Checkout.
 */
import { randomBytes } from "node:crypto";
import { computeQuote } from "./suite-pricing.js";

const PPP_PAYMENT_LINK =
  process.env.PPP_PAYMENT_LINK ||
  "https://www.slidphilabs.com/pps";

function cors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

function json(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(body));
}

function siteOrigin(req) {
  const proto = req.headers["x-forwarded-proto"] || "https";
  const host = req.headers["x-forwarded-host"] || req.headers.host || "slidphilabs.com";
  return `${proto}://${host}`;
}

/** Job size for the Stripe line item, e.g. "20 GB" or "512 MB". */
export function sizeLabel(bytes) {
  const b = Number(bytes) || 0;
  const gb = b / 1e9;
  if (gb >= 1) return `${gb >= 10 ? Math.round(gb) : Math.round(gb * 10) / 10} GB`;
  const mb = b / 1e6;
  return `${mb >= 1 ? Math.round(mb) : Math.round(mb * 100) / 100} MB`;
}

async function createCheckoutSession({ amountCents, quote, email, origin }) {
  try {
    const { createStripeCheckoutSession } = await import("./lib/payments-rails.js");
    return await createStripeCheckoutSession({
      amountCents,
      name: `SPL Pay Per Suite - ${quote.breakdown.op} | ${quote.breakdown.product}`,
      description: `${sizeLabel(quote.breakdown.bytes)} | ${quote.breakdown.data_class} | Suite meter`,
      sku: "ppp",
      email,
      origin,
      metadata: {
        // M1: the metered product is server-side, never client-chosen.
        // The client-supplied `product` only labels the quote; writing it
        // into Stripe metadata let access-verify grant that SKU for a
        // metered (50-cent) payment. Metadata always says "ppp".
        product: "ppp",
        op: quote.breakdown.op,
        data_class: quote.breakdown.data_class,
        bytes: String(quote.breakdown.bytes),
      },
      successPath: "/access",
      cancelPath: "/pps?cancel=1",
    });
  } catch {
    /* fall through to legacy single-key path */
  }

  const key =
    process.env.STRIPE_SECRET_KEY || process.env.STRIPE_RESTRICTED_KEY;
  if (!key) return null;

  const params = new URLSearchParams();
  params.set("mode", "payment");
  params.set("success_url", `${origin}/access?paid=1&product=auto&session_id={CHECKOUT_SESSION_ID}`);
  params.set("cancel_url", `${origin}/pps?cancel=1`);
  params.set("line_items[0][quantity]", "1");
  params.set("line_items[0][price_data][currency]", "usd");
  params.set("line_items[0][price_data][unit_amount]", String(amountCents));
  params.set(
    "line_items[0][price_data][product_data][name]",
    `SPL Pay Per Suite - ${quote.breakdown.op} | ${quote.breakdown.product}`
  );
  params.set(
    "line_items[0][price_data][product_data][description]",
    `${sizeLabel(quote.breakdown.bytes)} | ${quote.breakdown.data_class} | SPL Pay Per Suite`
  );
  [
    "card",
    "link",
    "cashapp",
    "amazon_pay",
    "us_bank_account",
    "klarna",
    "affirm",
    "afterpay_clearpay",
  ].forEach((m, i) => params.set(`payment_method_types[${i}]`, m));
  params.set("metadata[sku]", "ppp");
  params.set("metadata[product]", "ppp"); // M1: server-side meter product, never client-chosen
  params.set("metadata[op]", quote.breakdown.op);
  params.set("metadata[data_class]", quote.breakdown.data_class);
  params.set("metadata[bytes]", String(quote.breakdown.bytes));
  if (email) params.set("customer_email", email);
  params.set("submit_type", "pay");
  params.set("allow_promotion_codes", "true");

  const r = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params.toString(),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    throw new Error(data?.error?.message || `Stripe ${r.status}`);
  }
  return data;
}

export default async function handler(req, res) {
  cors(res);
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    return res.end();
  }
  if (req.method !== "POST") {
    return json(res, 405, { error: "Method not allowed" });
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return json(res, 400, { error: "Invalid JSON" });
    }
  }
  body = body || {};

  const quote = computeQuote({
    product: String(body.product || "auto"),
    dataClass: String(body.dataClass || body.data_class || "unknown"),
    op: String(body.op || "compress"),
    bytes: body.bytes,
  });

  const email = String(body.email || "").trim().slice(0, 120);
  const origin = siteOrigin(req);

  // Free showcase - no Stripe
  if (quote.free || quote.amount_cents === 0) {
    // L2: free-access token from a CSPRNG, not a non-cryptographic PRNG (the token is
    // carried in an access URL, so guessing it must be infeasible).
    const token = "free_" + randomBytes(16).toString("hex");
    return json(res, 200, {
      ok: true,
      mode: "free_showcase",
      free: true,
      token,
      quote,
      access_url:
        origin +
        "/access?product=suite-free&free=1&token=" +
        encodeURIComponent(token),
      next: "First 1 GB of input is free once per IP - submit the job from /pps (no payment).",
      instructions:
        "This quote is $0 (free showcase). Submit your project on the suite page without Stripe.",
    });
  }

  try {
    const session = await createCheckoutSession({
      amountCents: quote.amount_cents,
      quote,
      email,
      origin,
    });
    if (session?.url) {
      return json(res, 200, {
        ok: true,
        mode: "checkout_session",
        free: false,
        url: session.url,
        session_id: session.id,
        quote,
      });
    }
  } catch (e) {
    console.error("ppp-checkout session failed:", e.message || e);
  }

  const link = new URL(PPP_PAYMENT_LINK);
  if (email) link.searchParams.set("prefilled_email", email);

  return json(res, 200, {
    ok: true,
    mode: "payment_link",
    free: false,
    url: link.toString(),
    quote,
    instructions:
      "On Stripe, set the amount to $" +
      quote.amount_display +
      " (your live quote). Then return here to submit the project.",
  });
}

