/**
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 * SPL Pay Per Suite - agentic commerce (x402)
 *
 * Humans: Stripe on /pps
 * Agents: POST /api/x402-suite
 *   1) No payment -> 402 + requirements (compatible with x402-client payFetch)
 *   2) X-PAYMENT / PAYMENT-SIGNATURE header -> verify Solana SPL transfer -> job intake
 *
 * Env:
 *   X402_PAY_TO          Solana recipient pubkey (required for live 402)
 *   X402_ASSET           SPL mint (default: USDC mainnet mint EPjFW... (override with X402_ASSET))
 *   X402_NETWORK         solana-devnet | solana-mainnet-beta (default solana-mainnet-beta)
 *   X402_TOKEN_DECIMALS  default 6 (USDC)
 *   SOLANA_RPC_URL       RPC for send+confirm
 *   X402_DEV_BYPASS      if "1", accept X-PAYMENT-DEV: ok for dry-run (staging only)
 *   NOTION_TOKEN         optional job log
 */
import { randomBytes } from "node:crypto";
import "./lib/prod-guard.mjs";
import { computeQuote } from "./suite-pricing.js";
import { paidCors } from "./lib/cors.mjs";
import { logInternal } from "./lib/http-fail.mjs";
import {
  consumePaymentTx,
  alreadyUsedResponse,
} from "./lib/x402-spent-ledger.mjs";
import {
  issuePaymentReference,
  verifyPaymentReference,
  referenceFromProof,
  txContainsMemo,
  txInputContainsReference,
  consumePaymentReference,
} from "./lib/x402-reference.mjs";

const DB = (
  process.env.NOTION_GROK_NOTES_DB ||
  process.env.NOTION_GROK_NOTES_PAGE_ID ||
  "d428f47a-3c51-49b1-914e-cbd7f90809b0"
).replace(
  /^([0-9a-f]{8})([0-9a-f]{4})([0-9a-f]{4})([0-9a-f]{4})([0-9a-f]{12})$/i,
  "$1-$2-$3-$4-$5"
);
const NOTION_VERSION = "2022-06-28";

// USDC mainnet mint (override with X402_ASSET). Devnet USDC often custom.
const DEFAULT_USDC_MAINNET = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const DEFAULT_USDC_DEVNET = "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU";
const BASE_USDC_MAINNET = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
const BASE_NETWORK = "eip155:8453";
const TRANSFER_TOPIC =
  "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

function cors(req, res) {
  paidCors(req, res, "GET, POST, OPTIONS");

  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, X-PAYMENT, PAYMENT-SIGNATURE, X-PAYMENT-DEV, Authorization"
  );
  res.setHeader("Access-Control-Expose-Headers", "PAYMENT-REQUIRED, PAYMENT-RESPONSE, X-PAYMENT-RESPONSE");
}

function json(res, status, body, extraHeaders = {}) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  for (const [k, v] of Object.entries(extraHeaders)) res.setHeader(k, v);
  res.end(JSON.stringify(body));
}

function clean(s, max = 2000) {
  return String(s || "")
    .trim()
    .slice(0, max);
}

function networkConfig() {
  const network = process.env.X402_NETWORK || "solana-mainnet-beta";
  const isMain = /mainnet/i.test(network) || network === "solana";
  const payTo = process.env.X402_PAY_TO || "";
  const asset =
    process.env.X402_ASSET || (isMain ? DEFAULT_USDC_MAINNET : DEFAULT_USDC_DEVNET);
  const decimals = Number(process.env.X402_TOKEN_DECIMALS || 6);
  const rpc =
    process.env.SOLANA_RPC_URL ||
    (isMain ? "https://api.mainnet-beta.solana.com" : "https://api.devnet.solana.com");
  return { network: isMain ? "solana-mainnet-beta" : network, payTo, asset, decimals, rpc, enabled: !!payTo };
}

function baseConfig() {
  const payTo =
    process.env.X402_PAY_TO_BASE ||
    process.env.X402_PAY_TO_EVM ||
    process.env.X402_EVM_PAY_TO ||
    "";
  const asset = process.env.X402_ASSET_BASE || BASE_USDC_MAINNET;
  const decimals = Number(process.env.X402_TOKEN_DECIMALS || 6);
  const rpc = process.env.BASE_RPC_URL || "https://mainnet.base.org";
  const enabled = process.env.X402_BASE_ENABLED !== "0" && !!payTo;
  return { network: BASE_NETWORK, payTo, asset, decimals, rpc, enabled };
}

function isBaseNetwork(n) {
  const s = String(n || "").toLowerCase();
  return s === "eip155:8453" || s === "base" || s === "base-mainnet" || s.includes("8453");
}

function isSolanaNetwork(n) {
  const s = String(n || "").toLowerCase();
  return s.includes("solana") || s.startsWith("solana:");
}

/** USD cents -> raw SPL integer string */
function centsToRawAmount(cents, decimals) {
  // amount = cents/100 * 10^decimals
  const whole = BigInt(cents);
  // cents * 10^(decimals-2) when decimals >= 2
  if (decimals >= 2) {
    return (whole * 10n ** BigInt(decimals - 2)).toString();
  }
  return whole.toString();
}

function buildAccepts(quote, { email } = {}) {
  const sol = networkConfig();
  const base = baseConfig();
  const extra = {
    amount_cents: quote.amount_cents,
    amount_usd: quote.amount_display,
    quote: quote.breakdown,
    service: "SPL Pay Per Suite",
    human_checkout: "https://www.slidphilabs.com/pps",
  };
  // M3: per-challenge signed references, one per rail (see x402-reference.mjs).
  const refFor = (network) => {
    const issued = issuePaymentReference({
      resource: "spl-pay-per-suite",
      amount_cents: quote.amount_cents,
      network,
      email,
    });
    return issued.ok ? issued.token : null;
  };
  const accepts = [];
  if (sol.enabled || sol.payTo) {
    accepts.push({
      scheme: "exact",
      network: sol.network,
      maxAmountRequired: centsToRawAmount(quote.amount_cents, sol.decimals),
      asset: sol.asset,
      payTo: sol.payTo,
      resource: "spl-pay-per-suite",
      description: `SPL Pay Per Suite | $${quote.amount_display} | Solana USDC`,
      mimeType: "application/json",
      extra: { ...extra, chain: "solana", reference: refFor(sol.network) },
    });
  }
  if (base.enabled) {
    accepts.push({
      scheme: "exact",
      network: base.network,
      maxAmountRequired: centsToRawAmount(quote.amount_cents, base.decimals),
      asset: base.asset,
      payTo: base.payTo,
      resource: "spl-pay-per-suite",
      description: `SPL Pay Per Suite | $${quote.amount_display} | Base USDC`,
      mimeType: "application/json",
      extra: { ...extra, chain: "base", eip3009: true, reference: refFor(base.network) },
    });
  }
  if (!accepts.length) {
    accepts.push({
      scheme: "exact",
      network: sol.network,
      maxAmountRequired: centsToRawAmount(quote.amount_cents, 6),
      asset: sol.asset,
      payTo: "",
      resource: "spl-pay-per-suite",
      description: "Configure X402_PAY_TO / X402_PAY_TO_BASE",
      mimeType: "application/json",
      extra,
    });
  }
  return {
    x402Version: 1,
    accepts,
    error: "Payment required for agentic suite job",
  };
}

function getPaymentHeader(req) {
  const h = req.headers || {};
  return (
    h["x-payment"] ||
    h["X-PAYMENT"] ||
    h["payment-signature"] ||
    h["PAYMENT-SIGNATURE"] ||
    h["x-payment-signature"] ||
    null
  );
}

function decodePayment(headerVal) {
  if (!headerVal) return null;
  try {
    const raw = Buffer.from(String(headerVal).trim(), "base64").toString("utf8");
    return JSON.parse(raw);
  } catch {
    try {
      return JSON.parse(String(headerVal));
    } catch {
      return null;
    }
  }
}

async function solanaRpc(rpc, method, params) {
  const r = await fetch(rpc, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  const data = await r.json();
  if (data.error) throw new Error(data.error.message || JSON.stringify(data.error));
  return data.result;
}

/**
 * Net amount (raw base units) of `mint` received by `payTo` in a parsed
 * Solana transaction. Mirrors `solanaReceivedAmount` in x402-products.js
 * (the checked verifier); duplicated rather than imported because
 * importing x402-products pulls its whole handler dependency tree
 * (access-verify, payments-rails) into this route. Same semantics:
 * only post-minus-pre token-balance increases to the payee count.
 */
function solanaReceivedAmount(tx, { payTo, mint }) {
  const meta = tx && tx.meta;
  if (!meta || meta.err) return 0n;
  const keys = ((tx.transaction && tx.transaction.message && tx.transaction.message.accountKeys) || []).map((k) =>
    typeof k === "string" ? k : k && k.pubkey
  );
  const row = (b) => {
    const acct = keys[b.accountIndex];
    const isPayee = b.owner === payTo || acct === payTo;
    return isPayee && b.mint === mint ? BigInt((b.uiTokenAmount && b.uiTokenAmount.amount) || "0") : 0n;
  };
  const pre = (meta.preTokenBalances || []).reduce((a, b) => a + row(b), 0n);
  const post = (meta.postTokenBalances || []).reduce((a, b) => a + row(b), 0n);
  return post > pre ? post - pre : 0n;
}

/**
 * Verify payment proof from x402-client:
 * { x402Version, scheme, network, payload: { serializedTransaction } }
 *
 * Security fix 2026-12-12 (review finding C2): the old verifier never
 * inspected the transaction (no recipient/mint/amount check — it
 * returned the EXPECTED amount as if paid), adopted a client-supplied
 * signature whenever sendTransaction errored, and "optimistically
 * accepted" after ~6s without confirmation. Now, mirroring the checked
 * verifier in x402-products.js: confirmed-or-refused, and the fetched
 * transaction must move >= maxAmountRequired of the configured mint to
 * payTo. A client signature adopted after a send error is only ever a
 * candidate: it still has to confirm AND pass the getTransaction
 * inspection, so a signature for a nonexistent or wrong-payment tx can
 * never pass. Never accept an unconfirmed payment.
 */
async function verifySolanaPayment(proof, expected, { email } = {}) {
  const { rpc, payTo, asset } = networkConfig();
  if (!payTo) {
    return { ok: false, reason: "X402_PAY_TO not configured on server" };
  }
  const need = BigInt(expected.maxAmountRequired || "0");
  if (need <= 0n) return { ok: false, reason: "no amount required for this quote" };

  const ser = proof?.payload?.serializedTransaction || proof?.payload?.transaction;
  const sigOnly = proof?.payload?.signature || proof?.payload?.txSignature;

  let signature = null;
  let needReference = false;
  if (ser && !String(ser).startsWith("0x")) {
    try {
      signature = await solanaRpc(rpc, "sendTransaction", [
        ser,
        { encoding: "base64", preflightCommitment: "confirmed", skipPreflight: false },
      ]);
    } catch (e) {
      // L3: RPC error text stays server-side; the client gets the stable reason code.
      if (!sigOnly) {
        console.error("[x402-suite] sendTransaction failed:", String((e && e.message) || e));
        return { ok: false, reason: "send_transaction_failed" };
      }
      signature = sigOnly;
      needReference = true;
    }
  } else if (sigOnly && !String(sigOnly).startsWith("0x")) {
    signature = sigOnly;
    needReference = true;
  }
  if (!signature) return { ok: false, reason: "no serializedTransaction or signature in payment payload" };

  // M3: signature-only proofs must carry a signed per-challenge
  // reference whose id appears in a memo (see x402-products.js).
  let verifiedRef = null;
  if (needReference) {
    const refToken = referenceFromProof(proof);
    if (!refToken) return { ok: false, reason: "payment_reference_required", signature };
    verifiedRef = verifyPaymentReference(refToken, {
      resource: expected.resource,
      amount_cents: Number(expected.extra?.amount_cents) || 0,
      network: expected.network,
      email,
    });
    if (!verifiedRef.ok) return { ok: false, reason: verifiedRef.reason, signature };
  }

  let confirmed = false;
  for (let i = 0; i < 12; i++) {
    const st = await solanaRpc(rpc, "getSignatureStatuses", [[signature], { searchTransactionHistory: true }]);
    const v = st?.value?.[0];
    if (v?.err) return { ok: false, reason: "tx failed on chain", signature };
    if (v?.confirmationStatus === "confirmed" || v?.confirmationStatus === "finalized") {
      confirmed = true;
      break;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  if (!confirmed) return { ok: false, reason: "confirmation pending; retry with the same signature", signature };

  const tx = await solanaRpc(rpc, "getTransaction", [
    signature,
    { encoding: "jsonParsed", commitment: "confirmed", maxSupportedTransactionVersion: 0 },
  ]);
  if (!tx) return { ok: false, reason: "tx not found", signature };
  const paid = solanaReceivedAmount(tx, { payTo, mint: asset });
  if (paid < need) {
    return { ok: false, reason: `USDC to payTo insufficient: got ${paid} need ${need}`, signature };
  }
  if (verifiedRef && !txContainsMemo(tx, verifiedRef.payload.ref)) {
    return { ok: false, reason: "payment_reference_missing_from_tx", signature };
  }
  return {
    ok: true,
    signature,
    network: expected.network,
    amount: paid.toString(),
    payTo,
    asset,
    referenceRef: verifiedRef ? verifiedRef.payload.ref : null,
  };
}

async function notionCreate(title, note) {
  const token = process.env.NOTION_TOKEN;
  if (!token) return { ok: false, reason: "no_token" };
  const r = await fetch("https://api.notion.com/v1/pages", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Notion-Version": NOTION_VERSION,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      parent: { database_id: DB },
      properties: {
        Name: { title: [{ text: { content: title.slice(0, 200) } }] },
        Note: { rich_text: [{ text: { content: note.slice(0, 1900) } }] },
        Priority: { select: { name: "High" } },
        Status: { select: { name: "New" } },
      },
    }),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data?.message || `Notion ${r.status}`);
  return { ok: true, id: data.id };
}

function jobId() {
  return (
    "X402-" +
    Date.now().toString(36).toUpperCase() +
    "-" +
    // L2: CSPRNG suffix (L2).
    randomBytes(4).toString("hex").toUpperCase()
  );
}

function parseBody(req) {
  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return null;
    }
  }
  return body || {};
}

function discovery() {
  const { network, payTo, asset, decimals } = networkConfig();
  return {
    service: "SPL Pay Per Suite",
    agentic_commerce: true,
    protocol: "x402",
    human_ui: "https://www.slidphilabs.com/pps",
    endpoints: {
      quote: "POST /api/ppp-quote",
      agent_job: "POST /api/x402-suite",
      stripe_job: "POST /api/ppp-job",
      stripe_checkout: "POST /api/ppp-checkout",
    },
    flow: [
      "POST /api/x402-suite with job JSON (no payment) -> 402 + accepts[]",
      "Pay via x402-client payFetch or sign SPL transfer for maxAmountRequired",
      "Retry same POST with X-PAYMENT header (base64 payment proof)",
      "200 + job_id - lab fulfills offline / email",
    ],
    payment: {
      scheme: "exact",
      network,
      asset,
      payTo: payTo || null,
      decimals,
      configured: !!payTo || baseConfig().enabled,
      base: {
        network: BASE_NETWORK,
        asset: baseConfig().asset,
        payTo: baseConfig().payTo || null,
        configured: baseConfig().enabled,
      },
    },
    client: {
      npm_hint: "use x402-client payFetch against this URL",
      mcp: "spl_pps_x402_job / spl_pps_x402_info",
      header: "X-PAYMENT",
    },
    note: "Stripe remains for humans. x402 is agent rail only.",
  };
}

function padAddressTopic(addr) {
  const a = String(addr || "").toLowerCase().replace(/^0x/, "");
  return "0x" + a.padStart(64, "0");
}

async function ethRpc(rpc, method, params) {
  const r = await fetch(rpc, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  const data = await r.json();
  if (data.error) throw new Error(data.error.message || JSON.stringify(data.error));
  return data.result;
}

async function verifyBasePayment(proof, expected, { email } = {}) {
  const base = baseConfig();
  if (!base.payTo) return { ok: false, reason: "X402_PAY_TO_BASE not configured" };
  const asset = (expected.asset || base.asset).toLowerCase();
  const payTo = (expected.payTo || base.payTo).toLowerCase();
  const need = BigInt(expected.maxAmountRequired || "0");
  const txHash =
    proof?.payload?.transaction ||
    proof?.payload?.txHash ||
    proof?.payload?.tx ||
    (typeof proof?.payload?.signature === "string" &&
    String(proof.payload.signature).startsWith("0x") &&
    String(proof.payload.signature).length === 66
      ? proof.payload.signature
      : null);
  if (!txHash || !String(txHash).startsWith("0x")) {
    return { ok: false, reason: "Base requires payload.transaction tx hash" };
  }
  // M3: signed per-challenge reference required; its id must appear in
  // the transaction input data (EIP-3009 nonce).
  const refToken = referenceFromProof(proof);
  if (!refToken) return { ok: false, reason: "payment_reference_required", signature: txHash };
  const verifiedRef = verifyPaymentReference(refToken, {
    resource: expected.resource,
    amount_cents: Number(expected.extra?.amount_cents) || 0,
    network: expected.network,
    email,
  });
  if (!verifiedRef.ok) return { ok: false, reason: verifiedRef.reason, signature: txHash };
  let receipt = null;
  for (let i = 0; i < 8; i++) {
    receipt = await ethRpc(base.rpc, "eth_getTransactionReceipt", [txHash]);
    if (receipt && receipt.status) break;
    await new Promise((r) => setTimeout(r, 750));
  }
  if (!receipt) return { ok: false, reason: "tx not found on Base", signature: txHash };
  if (receipt.status !== "0x1") return { ok: false, reason: "tx failed on Base", signature: txHash };
  const toTopic = padAddressTopic(payTo);
  let paid = 0n;
  for (const log of receipt.logs || []) {
    if (String(log.address || "").toLowerCase() !== asset) continue;
    if (!log.topics || log.topics[0]?.toLowerCase() !== TRANSFER_TOPIC) continue;
    if ((log.topics[2] || "").toLowerCase() !== toTopic) continue;
    paid += BigInt(log.data || "0x0");
  }
  if (paid < need) {
    return { ok: false, reason: `USDC to payTo insufficient: ${paid} < ${need}`, signature: txHash };
  }
  const tx = await ethRpc(base.rpc, "eth_getTransactionByHash", [txHash]).catch(() => null);
  if (!tx || !txInputContainsReference(tx, verifiedRef.payload.ref)) {
    return { ok: false, reason: "payment_reference_not_in_tx", signature: txHash };
  }
  return { ok: true, signature: txHash, network: BASE_NETWORK, payTo: base.payTo, asset: base.asset, referenceRef: verifiedRef.payload.ref };
}

function selectAccept(proof, requirements) {
  const accepts = requirements?.accepts || [];
  if (!accepts.length) return null;
  const net = proof?.network || proof?.payload?.network || proof?.payload?.chain || null;
  if (net) {
    const hit = accepts.find((a) => {
      const an = String(a.network || "").toLowerCase();
      const pn = String(net).toLowerCase();
      return an === pn || (isBaseNetwork(an) && isBaseNetwork(pn)) || (isSolanaNetwork(an) && isSolanaNetwork(pn));
    });
    if (hit) return hit;
  }
  const tx = proof?.payload?.transaction || proof?.payload?.txHash || proof?.payload?.signature;
  if (typeof tx === "string" && tx.startsWith("0x") && tx.length === 66) {
    return accepts.find((a) => isBaseNetwork(a.network)) || accepts[0];
  }
  if (proof?.payload?.serializedTransaction) {
    return accepts.find((a) => isSolanaNetwork(a.network)) || accepts[0];
  }
  return accepts[0];
}

async function verifyPayment(proof, requirements, { email } = {}) {
  const expected = selectAccept(proof, requirements);
  if (!expected) return { ok: false, reason: "no accepts" };
  if (isBaseNetwork(expected.network)) return verifyBasePayment(proof, expected, { email });
  return verifySolanaPayment(proof, expected, { email });
}

export default async function handler(req, res) {
  cors(req, res);
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    return res.end();
  }

  if (req.method === "GET") {
    return json(res, 200, discovery());
  }

  if (req.method !== "POST") {
    return json(res, 405, { error: "Method not allowed" });
  }

  const body = parseBody(req);
  if (body === null) return json(res, 400, { error: "Invalid JSON" });

  const product = clean(body.product || "auto", 40);
  const dataClass = clean(body.dataClass || body.data_class || "unknown", 40);
  const op = clean(body.op || "compress", 20);
  const bytes = Number(body.bytes) || 0;
  const email = clean(body.email, 120);
  const fileName = clean(body.fileName || body.file_name || "", 200);
  const note = clean(body.note, 800);
  const sampleHint = clean(body.sampleHint || body.sample_hint || "", 400);
  const tool = clean(body.tool || product, 40);

  const quote = computeQuote({ product, dataClass, op, bytes });
  const requirements = buildAccepts(quote, { email });
  const accept0 = requirements.accepts?.[0];
  // Either rail is enough to take payment: Solana (X402_PAY_TO) or Base (X402_PAY_TO_BASE).
  const payTo = networkConfig().payTo || (baseConfig().enabled ? baseConfig().payTo : "");

  // Free showcase - first 1 GB free once per IP, no x402 payment
  if (quote.free || quote.amount_cents === 0) {
    const jobId = "free_" + Date.now().toString(36);
    return json(res, 200, {
      ok: true,
      free: true,
      paid: false,
      job_id: jobId,
      quote,
      message:
        "First 1 GB of input is free once per IP - no payment. Job accepted for lab intake.",
      access_url: "https://www.slidphilabs.com/access?product=suite-free&free=1",
    });
  }

  // Dev bypass for staging agents
  const devHdr = req.headers["x-payment-dev"] || req.headers["X-PAYMENT-DEV"];
  const paymentHdr = getPaymentHeader(req);

  if (!paymentHdr && !(process.env.X402_DEV_BYPASS === "1" && devHdr === "ok")) {
    if (!payTo && process.env.X402_DEV_BYPASS !== "1") {
      return json(res, 503, {
        error: "Agentic x402 not configured",
        hint: "Set X402_PAY_TO (Solana) or X402_PAY_TO_BASE (Base 0x) as a Fly secret on spl-slidphilabs. Humans use https://www.slidphilabs.com/pps",
        quote,
        discovery: discovery(),
      });
    }
    const b64 = Buffer.from(JSON.stringify(requirements)).toString("base64");
    return json(res, 402, requirements, {
      "PAYMENT-REQUIRED": b64,
      "X-PAYMENT-REQUIRED": b64,
    });
  }

  // Payment present - verify
  let paymentResult = { ok: false };
  if (process.env.X402_DEV_BYPASS === "1" && devHdr === "ok") {
    paymentResult = { ok: true, signature: "dev-bypass", network: accept0.network, note: "X402_DEV_BYPASS" };
  } else {
    const proof = decodePayment(paymentHdr);
    if (!proof) {
      return json(res, 400, { error: "Invalid X-PAYMENT header (expected base64 JSON proof)" });
    }
    try {
      paymentResult = await verifyPayment(proof, requirements, { email });
    } catch (e) {
      return json(res, 402, {
        ...requirements,
        error: "Payment verification failed",
        request_id: logInternal(req, "x402-suite", e),
      });
    }
    if (!paymentResult.ok) {
      return json(
        res,
        402,
        {
          ...requirements,
          error: "Payment not accepted",
          detail: paymentResult.reason,
        },
        {
          "PAYMENT-REQUIRED": Buffer.from(JSON.stringify(requirements)).toString("base64"),
        }
      );
    }
  }

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json(res, 400, { error: "email must be valid if provided" });
  }

  const id = jobId();
  // M3: consume the per-challenge reference exactly once, before granting.
  if (paymentResult.referenceRef) {
    const refSpent = consumePaymentReference(paymentResult.referenceRef, {
      endpoint: "x402-suite", network: paymentResult.network || null,
    });
    if (!refSpent.ok) {
      return json(res, 409, { ...requirements, error: "Payment already used", reason: refSpent.reason });
    }
  }
  const spent = consumePaymentTx(paymentResult.signature, {
    endpoint: "x402-suite",
    ref: id,
    network: paymentResult.network || accept0?.network || null,
  });
  if (!spent.ok) {
    return json(res, 409, alreadyUsedResponse(spent.prior, requirements));
  }
  const title = `X402-JOB ${id} | ${op} | ${tool}`;
  const detail = [
    `Job: ${id}`,
    `Rail: x402 agentic`,
    `Email: ${email || "(none - agent job)"}`,
    `Amount: $${quote.amount_display} (${quote.amount_cents} cents)`,
    `Token raw: ${accept0.maxAmountRequired}`,
    `Network: ${accept0.network}`,
    `PayTo: ${accept0.payTo}`,
    `Asset: ${accept0.asset}`,
    `Tx: ${paymentResult.signature || "(n/a)"}`,
    `Op: ${op}`,
    `Tool: ${tool}`,
    `Product: ${product}`,
    `Data class: ${dataClass}`,
    `Bytes: ${bytes}`,
    `File: ${fileName || "(none)"}`,
    `Sample: ${sampleHint || "(none)"}`,
    `Note: ${note || "(none)"}`,
    `Payment note: ${paymentResult.note || ""}`,
  ].join("\n");

  let notion = { ok: false };
  try {
    notion = await notionCreate(title, detail);
  } catch (e) {
    notion = { ok: false, reason: String(e.message || e).slice(0, 200) };
  }

  const paymentResponse = {
    success: true,
    transaction: paymentResult.signature,
    network: paymentResult.network || accept0.network,
  };

  return json(
    res,
    200,
    {
      ok: true,
      service: "SPL Pay Per Suite",
      rail: "x402",
      job_id: id,
      quote,
      payment: paymentResponse,
      notion: notion.ok,
      message:
        "Agent job accepted. Lab runs the best available tool for your data class. Results email if provided.",
      human_ui: "https://www.slidphilabs.com/pps",
    },
    {
      "PAYMENT-RESPONSE": Buffer.from(JSON.stringify(paymentResponse)).toString("base64"),
      "X-PAYMENT-RESPONSE": Buffer.from(JSON.stringify(paymentResponse)).toString("base64"),
    }
  );
}
