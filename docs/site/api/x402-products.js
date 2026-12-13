/**
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 * x402 agentic commerce - all standing Slid Phi Labs products
 *
 * GET  /api/x402-products           -> full catalog (sku, price, stripe human link)
 * GET  /api/x402-products?sku=...     -> one product + sample 402 accepts
 * POST /api/x402-products           -> buy product
 *   body: { sku, email?, note? }
 *   no payment -> 402 + accepts[] (Solana mainnet USDC + Base mainnet USDC)
 *   X-PAYMENT  -> verify Solana SPL or Base USDC -> entitlement / access job logged
 *
 * Humans keep Stripe buy links. Agents use this rail for every standing SKU.
 *
 * Env:
 *   X402_PAY_TO        Solana base58 receive
 *   X402_PAY_TO_BASE   Base 0x receive (or X402_PAY_TO_EVM)
 *   X402_ASSET         Solana USDC mint (default mainnet)
 *   X402_ASSET_BASE    Base USDC (default Circle mainnet)
 *   X402_NETWORK       solana-mainnet-beta (default)
 *   SOLANA_RPC_URL, BASE_RPC_URL, X402_DEV_BYPASS
 *   X402_CLAIM_SECRET  required HMAC for Access claim (no fallback; M5)
 */

import { randomBytes } from "node:crypto";
import "./lib/prod-guard.mjs";
import { signClaim } from "./lib/x402-claim.mjs";
import { paidCors } from "./lib/cors.mjs";
import { isOwnerRequest } from "./lib/owner-gratis.mjs";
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
import {
  buildDeliverable,
  normalizeSku as accessNormalizeSku,
} from "./access-verify.js";
import { logInternal } from "./lib/http-fail.mjs";
import {
  PRODUCT_CATALOG as CATALOG,
  SKU_ALIASES as ALIASES,
  resolveSku,
} from "./lib/payments-rails.js";

const DB = (
  process.env.NOTION_GROK_NOTES_DB ||
  process.env.NOTION_GROK_NOTES_PAGE_ID ||
  "d428f47a-3c51-49b1-914e-cbd7f90809b0"
).replace(
  /^([0-9a-f]{8})([0-9a-f]{4})([0-9a-f]{4})([0-9a-f]{4})([0-9a-f]{12})$/i,
  "$1-$2-$3-$4-$5"
);
const NOTION_VERSION = "2022-06-28";

const DEFAULT_USDC_MAINNET = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const DEFAULT_USDC_DEVNET = "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU";
const BASE_USDC_MAINNET = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
const BASE_NETWORK = "eip155:8453";
const TRANSFER_TOPIC =
  "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

function enrich(p, sku) {
  if (!p) return p;
  const out = { ...p };
  if (!out.access) out.access = "https://www.slidphilabs.com/access?product=" + sku;
  if (!out.fulfill_email) out.fulfill_email = "corey@slidphilabs.com";
  return out;
}

function cors(req, res) {
  paidCors(req, res, "GET, POST, OPTIONS");

  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, X-PAYMENT, PAYMENT-SIGNATURE, X-PAYMENT-DEV, Authorization"
  );
  res.setHeader(
    "Access-Control-Expose-Headers",
    "PAYMENT-REQUIRED, PAYMENT-RESPONSE, X-PAYMENT-RESPONSE"
  );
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

function solanaConfig() {
  const network = process.env.X402_NETWORK || "solana-mainnet-beta";
  const isMain = /mainnet/i.test(network) || network === "solana";
  const payTo = (
    process.env.X402_PAY_TO ||
    process.env.PAY_SOLANA_ADDRESS ||
    process.env.BLOKZ_SOLANA_ADDRESS ||
    ""
  ).trim();
  const asset =
    process.env.X402_ASSET || (isMain ? DEFAULT_USDC_MAINNET : DEFAULT_USDC_DEVNET);
  const decimals = Number(process.env.X402_TOKEN_DECIMALS || 6);
  const rpc =
    process.env.SOLANA_RPC_URL ||
    (isMain ? "https://api.mainnet-beta.solana.com" : "https://api.devnet.solana.com");
  return {
    network: isMain ? "solana-mainnet-beta" : network,
    payTo,
    asset,
    decimals,
    rpc,
    enabled: !!payTo,
  };
}

function networkConfig() {
  return solanaConfig();
}

function baseConfig() {
  const payTo = (
    process.env.X402_PAY_TO_BASE ||
    process.env.X402_PAY_TO_EVM ||
    process.env.X402_EVM_PAY_TO ||
    process.env.PAY_EVM_ADDRESS ||
    process.env.BLOKZ_WALLET_ADDRESS ||
    ""
  ).trim();
  const asset = process.env.X402_ASSET_BASE || BASE_USDC_MAINNET;
  const decimals = Number(process.env.X402_TOKEN_DECIMALS || 6);
  const rpc = process.env.BASE_RPC_URL || "https://mainnet.base.org";
  const enabled = process.env.X402_BASE_ENABLED !== "0" && !!payTo;
  return {
    network: BASE_NETWORK,
    payTo,
    asset,
    decimals,
    rpc,
    enabled,
  };
}

function isBaseNetwork(n) {
  const s = String(n || "").toLowerCase();
  return (
    s === "eip155:8453" ||
    s === "base" ||
    s === "base-mainnet" ||
    s === "base-mainnet-beta" ||
    s.includes("8453")
  );
}

function isSolanaNetwork(n) {
  const s = String(n || "").toLowerCase();
  return s.includes("solana") || s.startsWith("solana:");
}

function centsToRawAmount(cents, decimals) {
  const whole = BigInt(cents);
  if (decimals >= 2) return (whole * 10n ** BigInt(decimals - 2)).toString();
  return whole.toString();
}

function publicProduct(sku) {
  const p = enrich(CATALOG[sku], sku);
  if (!p) return null;
  const out = {
    sku,
    name: p.name,
    amount_cents: p.amount_cents,
    amount_usd: ((p.amount_cents || 0) / 100).toFixed(2),
    kind: p.kind,
    blurb: p.blurb,
    human_stripe: p.kind === "usage" ? null : p.stripe || null,
    agent_buy: p.kind === "usage" ? (p.x402 || "https://www.slidphilabs.com/quikgater") : "POST /api/x402-products",
  };
  if (p.oss_npm) out.oss_npm = p.oss_npm;
  if (p.access) out.access = p.access;
  if (sku === "gao-entry") {
    out.sponsor = "Slid Phi Labs | slidphilabs.com";
    out.olympiad = "https://www.slidphilabs.com/olympiad";
  }
  return out;
}

function buildAccepts(sku, { email } = {}) {
  const p = CATALOG[sku];
  const sol = solanaConfig();
  const base = baseConfig();
  // M3: each accept carries its own signed per-challenge reference,
  // bound to resource + amount + network + buyer email. The payer
  // must carry the reference id on chain (memo / EIP-3009 nonce).
  const refFor = (network) => {
    const issued = issuePaymentReference({
      resource: `spl-product:${sku}`,
      amount_cents: p.amount_cents,
      network,
      email,
    });
    return issued.ok ? issued.token : null;
  };
  const extra = {
    sku,
    name: p.name,
    amount_cents: p.amount_cents,
    amount_usd: (p.amount_cents / 100).toFixed(2),
    kind: p.kind,
    human_stripe: p.stripe || null,
    access:
      p.access ||
      "https://www.slidphilabs.com/access?product=" + encodeURIComponent(sku),
  };
  const accepts = [];
  if (sol.enabled) {
    accepts.push({
      scheme: "exact",
      network: sol.network,
      maxAmountRequired: centsToRawAmount(p.amount_cents, sol.decimals),
      asset: sol.asset,
      payTo: sol.payTo,
      resource: `spl-product:${sku}`,
      description: `${p.name} | $${(p.amount_cents / 100).toFixed(2)} | Solana USDC | Slid Phi Labs`,
      mimeType: "application/json",
      extra: { ...extra, chain: "solana", reference: refFor(sol.network) },
    });
  }
  if (base.enabled) {
    accepts.push({
      scheme: "exact",
      network: base.network,
      maxAmountRequired: centsToRawAmount(p.amount_cents, base.decimals),
      asset: base.asset,
      payTo: base.payTo,
      resource: `spl-product:${sku}`,
      description: `${p.name} | $${(p.amount_cents / 100).toFixed(2)} | Base USDC | Slid Phi Labs`,
      mimeType: "application/json",
      extra: { ...extra, chain: "base", eip3009: true, reference: refFor(base.network) },
    });
  }
  if (!accepts.length) {
    accepts.push({
      scheme: "exact",
      network: sol.network,
      maxAmountRequired: centsToRawAmount(p.amount_cents, 6),
      asset: sol.asset,
      payTo: "",
      resource: `spl-product:${sku}`,
      description: `${p.name} | configure X402_PAY_TO / X402_PAY_TO_BASE`,
      mimeType: "application/json",
      extra,
    });
  }
  return {
    x402Version: 1,
    accepts,
    error: `Payment required for ${p.name}`,
  };
}

function getPaymentHeader(req) {
  const h = req.headers || {};
  return (
    h["x-payment"] ||
    h["X-PAYMENT"] ||
    h["payment-signature"] ||
    h["PAYMENT-SIGNATURE"] ||
    null
  );
}

function decodePayment(headerVal) {
  if (!headerVal) return null;
  try {
    return JSON.parse(Buffer.from(String(headerVal).trim(), "base64").toString("utf8"));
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
 * Solana transaction. `payTo` may be the wallet (token-balance owner) or the
 * token account itself. Pure; exported for tests.
 */
export function solanaReceivedAmount(tx, { payTo, mint }) {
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

async function verifySolanaPayment(proof, expected, { email } = {}) {
  // Security fix 2026-11-22: the old verifier accepted ANY confirmed
  // signature (never checked recipient, mint or amount) and returned ok
  // while confirmation was still pending. Now: confirmed-or-refused, and the
  // transaction must move >= maxAmountRequired of the USDC mint to payTo.
  // M3: a signature-only proof (the server did not broadcast it) must
  // carry a signed per-challenge reference whose id appears in a memo
  // instruction — otherwise anyone watching the chain could resubmit
  // another buyer's transfer. A serialized transaction the server
  // broadcasts itself needs no reference: it is not public before
  // broadcast, so there is nothing to front-run.
  const { rpc, payTo, asset } = solanaConfig();
  if (!payTo) return { ok: false, reason: "X402_PAY_TO not configured" };
  const need = BigInt(expected.maxAmountRequired || "0");
  if (need <= 0n) return { ok: false, reason: "no amount required for this SKU" };

  const ser = proof?.payload?.serializedTransaction || proof?.payload?.transaction;
  const sigOnly = proof?.payload?.signature || proof?.payload?.txSignature;

  let signature = null;
  let broadcastByServer = false;
  let needReference = false;
  if (ser && !String(ser).startsWith("0x")) {
    try {
      signature = await solanaRpc(rpc, "sendTransaction", [
        ser,
        { encoding: "base64", preflightCommitment: "confirmed", skipPreflight: false },
      ]);
      broadcastByServer = true;
    } catch (e) {
      // L3: RPC error text is logged server-side only; the client gets the stable reason code.
      if (!sigOnly) {
        console.error("[x402-products] sendTransaction failed:", String((e && e.message) || e));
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
  void broadcastByServer;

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
  // M3: the memo must carry the reference id presented in the proof.
  if (verifiedRef && !txContainsMemo(tx, verifiedRef.payload.ref)) {
    return { ok: false, reason: "payment_reference_missing_from_tx", signature };
  }
  return { ok: true, signature, network: expected.network, payTo, asset, amount: paid.toString(), referenceRef: verifiedRef ? verifiedRef.payload.ref : null };
}

function padAddressTopic(addr) {
  const a = String(addr || "")
    .toLowerCase()
    .replace(/^0x/, "");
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

  // Security fix 2026-12-12 (review finding C3): exactly ONE tx hash
  // is accepted, lowercased before anything keys on it. The old code
  // collected a LIST of hashes, verified the SUM across them, and
  // recorded `seenReceipts.join(",")` as the spent key — so changing
  // the case or order of the same hashes produced a fresh key and the
  // same payment bought unlimited orders. A list (or a duplicate) is
  // now refused outright, before any receipt is read or spent.
  const candidates = [];
  const single =
    proof?.payload?.transaction ||
    proof?.payload?.txHash ||
    proof?.payload?.tx ||
    (typeof proof?.payload?.signature === "string" &&
    String(proof.payload.signature).startsWith("0x") &&
    String(proof.payload.signature).length === 66
      ? proof.payload.signature
      : null);
  if (single) candidates.push(single);
  const multi = proof?.payload?.transactions;
  if (Array.isArray(multi)) {
    for (const t of multi) {
      if (typeof t === "string" && t.startsWith("0x")) candidates.push(t);
    }
  }
  if (candidates.length !== 1) {
    return {
      ok: false,
      reason: `Base payment requires exactly one tx hash (got ${candidates.length})`,
    };
  }
  const txHash = String(candidates[0]).toLowerCase();
  if (!/^0x[0-9a-f]{64}$/.test(txHash)) {
    return { ok: false, reason: "malformed Base tx hash", signature: txHash };
  }

  // M3: Base transfers are public once broadcast, so a hash alone is
  // front-runnable. The proof must carry a signed per-challenge
  // reference, and the transaction's input data must carry its id
  // (EIP-3009 nonce). A plain transfer with no reference in its input
  // is refused — use transferWithAuthorization with nonce=reference,
  // or the Solana rail.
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
    return {
      ok: false,
      reason: `USDC Transfer to payTo insufficient: got ${paid} need ${need}`,
      signature: txHash,
    };
  }
  const tx = await ethRpc(base.rpc, "eth_getTransactionByHash", [txHash]).catch(() => null);
  if (!tx || !txInputContainsReference(tx, verifiedRef.payload.ref)) {
    return { ok: false, reason: "payment_reference_not_in_tx", signature: txHash };
  }
  return {
    ok: true,
    signature: txHash,
    network: BASE_NETWORK,
    payTo: base.payTo,
    asset: base.asset,
    amount: paid.toString(),
    referenceRef: verifiedRef.payload.ref,
  };
}

function selectAccept(proof, requirements) {
  const accepts = requirements?.accepts || [];
  if (!accepts.length) return null;
  const net = proof?.network || proof?.payload?.network || proof?.payload?.chain || null;
  if (net) {
    const hit = accepts.find((a) => {
      const an = String(a.network || "").toLowerCase();
      const pn = String(net).toLowerCase();
      return (
        an === pn ||
        (isBaseNetwork(an) && isBaseNetwork(pn)) ||
        (isSolanaNetwork(an) && isSolanaNetwork(pn))
      );
    });
    if (hit) return hit;
  }
  const tx =
    proof?.payload?.transaction || proof?.payload?.txHash || proof?.payload?.signature;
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

function orderId(sku) {
  return (
    "X402-" +
    sku
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, "")
      .slice(0, 12) +
    "-" +
    Date.now().toString(36).toUpperCase() +
    "-" +
    // L2: CSPRNG suffix (L2) (order ids are claim/spent-ledger refs).
    randomBytes(4).toString("hex").toUpperCase()
  );
}

function catalogResponse() {
  const sol = solanaConfig();
  const base = baseConfig();
  const products = Object.keys(CATALOG)
    .filter((sku) => !CATALOG[sku].retired && (CATALOG[sku].list || CATALOG[sku].kind === "support-oss" || CATALOG[sku].kind === "support" || CATALOG[sku].kind === "olympiad"))
    .map((sku) => publicProduct(sku));
  const rails = [];
  if (sol.enabled) {
    rails.push({
      scheme: "exact",
      network: sol.network,
      asset: sol.asset,
      payTo: sol.payTo,
      decimals: sol.decimals,
      chain: "solana",
    });
  }
  if (base.enabled) {
    rails.push({
      scheme: "exact",
      network: base.network,
      asset: base.asset,
      payTo: base.payTo,
      decimals: base.decimals,
      chain: "base",
    });
  }
  return {
    service: "Slid Phi Labs",
    protocol: "x402",
    rail: "agent",
    human_ui: "https://www.slidphilabs.com",
    suite_jobs: "POST /api/x402-suite",
    buy_product: "POST /api/x402-products",
    payment_header: "X-PAYMENT",
    payment: rails[0] || {
      scheme: "exact",
      network: sol.network,
      asset: sol.asset,
      payTo: null,
      decimals: 6,
      configured: false,
    },
    payment_rails: rails,
    configured: rails.length > 0,
    products,
    aliases: ALIASES,
    client_compat: [
      sol.enabled && "x402 exact | Solana SPL (serialized tx)",
      base.enabled && "Base USDC (tx hash after EIP-3009/transfer)",
    ].filter(Boolean).join(" | ") || "x402 not configured",
    note: `Stripe for humans. Agents: POST sku -> 402 accepts[] (${[sol.enabled && "Solana", base.enabled && "Base"].filter(Boolean).join(" + ") || "none configured"}) -> pay -> X-PAYMENT -> claim_token + entitlement. Open access_url or GET /api/access-verify?claim=spl1....`,
    product_face: "Slid Phi Labs",
    x402_access_autoclaim: true,
    access_claim: "GET /api/access-verify?claim=<claim_token>&product=<sku>",
    fulfill_email: "corey@slidphilabs.com",
  };
}

export default async function handler(req, res) {
  cors(req, res);
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    return res.end();
  }

  if (req.method === "GET") {
    const url = new URL(req.url || "/", "https://www.slidphilabs.com");
    const qSku = resolveSku(url.searchParams.get("sku") || url.searchParams.get("product"));
    if (qSku) {
      const pub = publicProduct(qSku);
      if (CATALOG[qSku]?.parked) {
        return json(res, 410, {
          error: "product_parked",
          sku: qSku,
          message: CATALOG[qSku].blurb || "Parked - not for sale.",
          info: "https://www.slidphilabs.com/pricing",
        });
      }
      if (CATALOG[qSku]?.kind === "usage" || CATALOG[qSku]?.sell === false) {
        return json(res, 200, {
          ...pub,
          mode: "usage",
          x402: CATALOG[qSku].x402 || null,
          how: "Hit the worker URL. Unpaid fetch returns HTTP 402. Seats use POST /api/x402-products.",
        });
      }
      const requirements = buildAccepts(qSku);
      return json(res, 200, {
        ...pub,
        sample_402: requirements,
        how: "POST /api/x402-products with { sku } -> 402; pay; retry with X-PAYMENT",
      });
    }
    return json(res, 200, catalogResponse());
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

  const sku = resolveSku(body.sku || body.product || body.id);
  if (!sku || !CATALOG[sku]) {
    return json(res, 400, {
      error: "Unknown product sku",
      known: Object.keys(CATALOG).filter((k) => !CATALOG[k].retired && CATALOG[k].list),
      aliases: Object.keys(ALIASES),
      suite_free: "Use POST /api/x402-suite with bytes <= 1GiB free - try-gate is retired",
    });
  }
  if (CATALOG[sku].retired) {
    return json(res, 410, {
      error: "product_retired",
      sku,
      message: CATALOG[sku].blurb || "Retired SKU. See /pricing.json.",
      suite: "https://www.slidphilabs.com/pps",
      x402_suite: "POST /api/x402-suite",
    });
  }

  if (CATALOG[sku].parked) {
    return json(res, 410, {
      error: "product_parked",
      sku,
      message: CATALOG[sku].blurb || "Parked - not for sale.",
      info: "https://www.slidphilabs.com/pricing",
    });
  }

  if (CATALOG[sku].kind === "usage" || CATALOG[sku].sell === false) {
    const u = CATALOG[sku];
    return json(res, 200, {
      ok: true,
      mode: "usage",
      sku,
      message: u.blurb,
      url: u.page || u.x402 || u.stripe,
      x402: u.x402 || null,
      note: "Pay per call on the worker. This SKU is not a Stripe seat.",
    });
  }

  const email = clean(body.email, 120);
  const note = clean(body.note, 800);
  // Owner lane (security fix 2026-11-22): ONLY the SPL_OWNER_TOKEN header
  // grants gratis. A typed email authenticates nothing -- the old
  // self-asserted email lane let anyone mint a signed "paid" claim for any
  // SKU. Gratis stays RECORDED (owner flag + gratis marker + ops log).
  const ownerOrder = isOwnerRequest(req);
  const p = CATALOG[sku];
  const requirements = buildAccepts(sku, { email });
  const accept0 = requirements.accepts[0];

  const devHdr = req.headers["x-payment-dev"] || req.headers["X-PAYMENT-DEV"];
  const paymentHdr = getPaymentHeader(req);

  if (!ownerOrder && !paymentHdr && !(process.env.X402_DEV_BYPASS === "1" && devHdr === "ok")) {
    const sol = solanaConfig();
    const base = baseConfig();
    if (!sol.enabled && !base.enabled && process.env.X402_DEV_BYPASS !== "1") {
      return json(res, 503, {
        error: "Agentic x402 not configured",
        hint: "Set X402_PAY_TO (Solana) and/or X402_PAY_TO_BASE (EVM 0x) as Fly secrets on spl-slidphilabs",
        sku,
      product: publicProduct(sku),
        human_stripe: p.stripe,
      });
    }
    const b64 = Buffer.from(JSON.stringify(requirements)).toString("base64");
    return json(res, 402, requirements, {
      "PAYMENT-REQUIRED": b64,
      "X-PAYMENT-REQUIRED": b64,
    });
  }

  let paymentResult = ownerOrder
    ? { ok: true, signature: "owner-gratis", network: "owner" }
    : { ok: false };
  if (!ownerOrder && process.env.X402_DEV_BYPASS === "1" && devHdr === "ok") {
    paymentResult = { ok: true, signature: "dev-bypass", network: accept0.network };
  } else if (!ownerOrder) {
    const proof = decodePayment(paymentHdr);
    if (!proof) return json(res, 400, { error: "Invalid X-PAYMENT header" });
    try {
      paymentResult = await verifyPayment(proof, requirements, { email });
    } catch (e) {
      return json(res, 402, {
        ...requirements,
        error: "Payment verification failed",
        request_id: logInternal(req, "x402-products", e),
      });
    }
    if (!paymentResult.ok) {
      return json(res, 402, {
        ...requirements,
        error: "Payment not accepted",
        detail: paymentResult.reason,
      });
    }
  }

  // M3: consume the per-challenge reference exactly once, before the
  // spent-tx ledger and before granting anything.
  if (!ownerOrder && paymentResult.referenceRef) {
    const refSpent = consumePaymentReference(paymentResult.referenceRef, {
      endpoint: "x402-products", sku, network: paymentResult.network || null,
    });
    if (!refSpent.ok) {
      return json(res, 409, { ...requirements, error: "Payment already used", reason: refSpent.reason });
    }
  }

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json(res, 400, { error: "email must be valid if provided" });
  }

  const net = paymentResult.network || accept0.network;
  const tx = paymentResult.signature || null;
  const id = orderId(sku);

  // Global consume-once: same txHash/signature cannot mint another order or suite job.
  const spent = ownerOrder ? { ok: true, owner: true } : consumePaymentTx(tx, {
    endpoint: "x402-products",
    ref: id,
    sku,
    network: net,
  });
  if (!spent.ok) {
    return json(res, 409, alreadyUsedResponse(spent.prior, requirements));
  }

  const signed = signClaim({
    order_id: id,
    sku,
    email: email || null,
    tx,
    network: net,
    amount_cents: ownerOrder ? 0 : p.amount_cents,
    owner: ownerOrder === true,
  });

  const deliverable = buildDeliverable({
    paid: true,
    sku: accessNormalizeSku(sku) || sku,
    sessionId: id,
    email: email || null,
    amountTotal: p.amount_cents,
    currency: "usd",
  });
  if (deliverable.entitlement) {
    deliverable.entitlement.rail = "x402";
    if (ownerOrder) deliverable.entitlement.gratis = "owner";
    deliverable.entitlement.order_id = id;
    deliverable.entitlement.tx = tx;
    deliverable.entitlement.network = net;
  }

  const claimToken = signed.ok ? signed.token : null;
  const accessUrl =
    `https://www.slidphilabs.com/access?product=${encodeURIComponent(sku)}` +
    (claimToken ? `&claim=${encodeURIComponent(claimToken)}` : "");

  const title = `X402-PRODUCT ${id} | ${p.name}`;
  const detail = [
    `Order: ${id}`,
    `Rail: x402 agentic product | auto-claim ON`,
    `SKU: ${sku}`,
    `Name: ${p.name}`,
    `Amount: $${(p.amount_cents / 100).toFixed(2)}`,
    `Email: ${email || "(none)"}`,
    `Tx: ${tx || "(n/a)"}`,
    `Network: ${net}`,
    `Claim: ${claimToken ? "issued" : "FAILED " + (signed.error || "")}`,
    `Access: ${accessUrl}`,
    `Note: ${note || "(none)"}`,
    `PACKAGE ACCESS -> corey@slidphilabs.com`,
  ].join("\n");

  let notion = { ok: false };
  try {
    notion = await notionCreate(title, detail);
  } catch (e) {
    notion = { ok: false, reason: String(e.message || e).slice(0, 200) };
  }

  const paymentResponse = {
    success: true,
    transaction: tx,
    network: net,
  };

  return json(
    res,
    200,
    {
      ok: true,
      rail: "x402",
      auto_claim: true,
      order_id: id,
      sku,
      sku,
      gratis: ownerOrder ? "owner" : undefined,
      product: publicProduct(sku),
      payment: paymentResponse,
      claim_token: claimToken,
      claim_expires_at: signed.ok ? signed.expires_at : null,
      claim_error: signed.ok ? null : signed.error,
      entitlement: deliverable.entitlement || null,
      deliverable,
      notion: notion.ok,
      access_url: accessUrl,
      access_verify:
        claimToken
          ? `https://www.slidphilabs.com/api/access-verify?product=${encodeURIComponent(sku)}&claim=${encodeURIComponent(claimToken)}`
          : null,
      package_access_email: "corey@slidphilabs.com",
      message: claimToken
        ? `Payment accepted for ${p.name}. Access auto-claim ready - open access_url or use claim_token with GET /api/access-verify.`
        : `Payment accepted for ${p.name}. Claim token failed (${signed.error}); email PACKAGE ACCESS to corey@slidphilabs.com with order ${id}.`,
    },
    {
      "PAYMENT-RESPONSE": Buffer.from(JSON.stringify(paymentResponse)).toString("base64"),
      "X-PAYMENT-RESPONSE": Buffer.from(JSON.stringify(paymentResponse)).toString("base64"),
    }
  );
}
