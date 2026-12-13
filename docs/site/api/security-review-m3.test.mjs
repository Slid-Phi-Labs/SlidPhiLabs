/** M3 tests (security review Dec 12, 2026): x402 proofs must be tied
 * to the buyer via a per-challenge reference. A public transfer alone
 * is front-runnable: an observer could resubmit it first. Now every
 * 402 carries a signed single-use reference bound to resource/amount/
 * network/email, which the payer must carry on chain (Solana memo,
 * Base EIP-3009 input). Fake RPC only; no network, no real keys. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "m3-verify-"));
process.env.AUTH_DIR = dir;
process.env.X402_PAY_TO = "PayToWallet11111111111111111111111111111111";
process.env.X402_ASSET = "USDCMint1111111111111111111111111111111111";
process.env.X402_NETWORK = "solana-mainnet-beta";
process.env.SOLANA_RPC_URL = "https://rpc.example.invalid";
process.env.X402_PAY_TO_BASE = "0x1111111111111111111111111111111111111111";
process.env.X402_ASSET_BASE = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
process.env.BASE_RPC_URL = "https://rpc.example.invalid";
process.env.X402_CLAIM_SECRET = "test-claim-secret-m3-long-enough";
process.env.X402_DEV_BYPASS = "0";
delete process.env.NOTION_TOKEN;

const PAY_TO = process.env.X402_PAY_TO;
const MINT = process.env.X402_ASSET;
const BASE_PAY_TO = process.env.X402_PAY_TO_BASE.toLowerCase();
const BASE_ASSET = process.env.X402_ASSET_BASE.toLowerCase();
const TRANSFER_TOPIC = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

const suite = (await import("./x402-suite.js")).default;
const products = (await import("./x402-products.js")).default;
const {
  issuePaymentReference, verifyPaymentReference, txContainsMemo,
  txInputContainsReference, consumePaymentReference, base58Decode,
} = await import("./lib/x402-reference.mjs");

function mockRes() {
  let body = "";
  return {
    res: { statusCode: 200, headers: {}, setHeader(k, v) { this.headers[String(k).toLowerCase()] = String(v); }, end(d) { if (d !== undefined) body += String(d); } },
    json: () => JSON.parse(body),
  };
}
const call = async (handler, req) => {
  const m = mockRes();
  await handler(req, m.res);
  return { status: m.res.statusCode, json: m.json() };
};
const proofB64 = (p) => Buffer.from(JSON.stringify(p)).toString("base64");
const decodeRef = (token) => JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"));

// ---------- reference unit ----------

test("M3: reference issue/verify — tamper, expiry, and binding mismatches fail", () => {
  const issued = issuePaymentReference({ resource: "spl-product:rider-solo", amount_cents: 1200, network: "solana-mainnet-beta", email: "buyer@example.com" });
  assert.equal(issued.ok, true);
  const bind = { resource: "spl-product:rider-solo", amount_cents: 1200, network: "solana-mainnet-beta", email: "buyer@example.com" };
  assert.equal(verifyPaymentReference(issued.token, bind).ok, true);
  assert.equal(verifyPaymentReference(issued.token + "x", bind).reason, "reference_bad_sig");
  assert.equal(verifyPaymentReference(issued.token, { ...bind, amount_cents: 1201 }).reason, "reference_amount_mismatch");
  assert.equal(verifyPaymentReference(issued.token, { ...bind, resource: "spl-product:other" }).reason, "reference_resource_mismatch");
  assert.equal(verifyPaymentReference(issued.token, { ...bind, email: "attacker@example.com" }).reason, "reference_email_mismatch");
  assert.equal(verifyPaymentReference(issued.token, { ...bind, nowSec: Math.floor(Date.now() / 1000) + 601 }).reason, "reference_expired");
  assert.equal(issuePaymentReference({ resource: "", amount_cents: 0, network: "" }).ok, false);
  // Single-use consumption.
  assert.equal(consumePaymentReference(issued.payload.ref, {}, process.env).ok, true);
  assert.equal(consumePaymentReference(issued.payload.ref, {}, process.env).reason, "reference_already_used");
});

test("M3: memo/input carrying detection — parsed memo, base58 data, EVM input", () => {
  const ref = "abcdef0123456789abcdef0123456789";
  assert.equal(txContainsMemo({ transaction: { message: { instructions: [{ parsed: { info: { memo: `pay ${ref} now` } } }] } } }, ref), true);
  assert.equal(txContainsMemo({ transaction: { message: { instructions: [{ data: "plain" }] } } }, ref), false);
  const b58 = (() => {
    // Encode "xx<ref>yy" as base58 via the lib's decoder inverse (hand-rolled here).
    const buf = Buffer.from(`xx${ref}yy`, "utf8");
    const alphabet = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
    let n = BigInt("0x" + buf.toString("hex"));
    let out = "";
    while (n > 0n) { out = alphabet[Number(n % 58n)] + out; n /= 58n; }
    return out;
  })();
  assert.equal(base58Decode(b58).toString("utf8"), `xx${ref}yy`);
  assert.equal(txContainsMemo({ transaction: { message: { instructions: [{ data: b58 }] } } }, ref), true);
  assert.equal(txInputContainsReference({ input: "0x" + ref }, ref), true);
  assert.equal(txInputContainsReference({ input: "0xdeadbeef" }, ref), false);
  assert.equal(txInputContainsReference({ input: "" }, ref), false);
});

// ---------- Solana front-running (x402-suite) ----------

function solTx({ to, mint, amount, ref }) {
  return {
    meta: {
      err: null,
      preTokenBalances: [{ accountIndex: 1, mint, owner: to, uiTokenAmount: { amount: "0" } }],
      postTokenBalances: [{ accountIndex: 1, mint, owner: to, uiTokenAmount: { amount: String(amount) } }],
    },
    transaction: {
      message: {
        accountKeys: ["Payer11111111111111111111111111111111111", to],
        instructions: ref ? [{ programId: "MemoSq4gqABAXKb96qnH8TysNcWxMyWC5XgDLGmfcHr", parsed: { info: { memo: `spl-x402:${ref}` } } }] : [],
      },
    },
  };
}

async function suite402(email) {
  const out = await call(suite, { method: "POST", headers: {}, query: {}, url: "/api/x402-suite",
    body: { product: "auto", op: "compress", bytes: 20e9, data_class: "text", email } });
  assert.equal(out.status, 402, JSON.stringify(out.json).slice(0, 200));
  const sol = (out.json.accepts || []).find((a) => String(a.network).includes("solana"));
  const need = BigInt(sol.maxAmountRequired);
  const token = sol.extra.reference;
  assert.ok(token, "402 must carry a signed reference");
  return { need, token, ref: decodeRef(token).ref };
}

function installSolRpc(txBySig) {
  globalThis.fetch = async (_url, opts) => {
    const { method, params } = JSON.parse(opts.body);
    if (method === "getSignatureStatuses") {
      return { json: async () => ({ result: { value: [{ confirmationStatus: "confirmed", err: null }] } }) };
    }
    if (method === "getTransaction") return { json: async () => ({ result: txBySig[params[0]] ?? null }) };
    throw new Error("unexpected rpc " + method);
  };
}
const realFetch = globalThis.fetch;
let sigN = 0;
const sig = () => `SigM3${++sigN}AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA`;

test("M3: Solana signature-only proof without a reference is refused even when the tx is valid", async () => {
  const s = sig();
  const { need } = await suite402("buyer@example.com");
  installSolRpc({ [s]: solTx({ to: PAY_TO, mint: MINT, amount: need, ref: "deadbeefdeadbeefdeadbeefdeadbeef" }) });
  try {
    const out = await call(suite, { method: "POST", headers: { "x-payment": proofB64({ x402Version: 1, network: "solana-mainnet-beta", payload: { signature: s } }) }, query: {}, url: "/api/x402-suite",
      body: { product: "auto", op: "compress", bytes: 20e9, data_class: "text", email: "buyer@example.com" } });
    assert.equal(out.status, 402);
    assert.match(JSON.stringify(out.json), /payment_reference_required/);
  } finally { globalThis.fetch = realFetch; }
});

test("M3: reference presented but memo missing from the tx is refused; with memo it pays; replay of the same reference is 409", async () => {
  const s = sig();
  const { need, token, ref } = await suite402("buyer@example.com");
  // Memo missing: the tx pays correctly but carries no reference.
  installSolRpc({ [s]: solTx({ to: PAY_TO, mint: MINT, amount: need }) });
  try {
    const noMemo = await call(suite, { method: "POST", headers: { "x-payment": proofB64({ x402Version: 1, network: "solana-mainnet-beta", reference: token, payload: { signature: s } }) }, query: {}, url: "/api/x402-suite",
      body: { product: "auto", op: "compress", bytes: 20e9, data_class: "text", email: "buyer@example.com" } });
    assert.equal(noMemo.status, 402);
    assert.match(JSON.stringify(noMemo.json), /payment_reference_missing_from_tx/);
  } finally { globalThis.fetch = realFetch; }

  // With the memo, the same signature pays — and a front-runner replay
  // of the same proof+reference gets 409 (reference already consumed).
  const s2 = sig();
  installSolRpc({ [s2]: solTx({ to: PAY_TO, mint: MINT, amount: need, ref }) });
  try {
    const ok = await call(suite, { method: "POST", headers: { "x-payment": proofB64({ x402Version: 1, network: "solana-mainnet-beta", reference: token, payload: { signature: s2 } }) }, query: {}, url: "/api/x402-suite",
      body: { product: "auto", op: "compress", bytes: 20e9, data_class: "text", email: "buyer@example.com" } });
    assert.equal(ok.status, 200, JSON.stringify(ok.json).slice(0, 300));
    const replay = await call(suite, { method: "POST", headers: { "x-payment": proofB64({ x402Version: 1, network: "solana-mainnet-beta", reference: token, payload: { signature: s2 } }) }, query: {}, url: "/api/x402-suite",
      body: { product: "auto", op: "compress", bytes: 20e9, data_class: "text", email: "buyer@example.com" } });
    assert.equal(replay.status, 409);
  } finally { globalThis.fetch = realFetch; }
});

test("M3: front-runner with their OWN reference cannot spend the buyer's memo-bound tx", async () => {
  const s = sig();
  const buyer = await suite402("buyer@example.com");
  const attacker = await suite402("attacker@example.com");
  installSolRpc({ [s]: solTx({ to: PAY_TO, mint: MINT, amount: buyer.need, ref: buyer.ref }) });
  try {
    const out = await call(suite, { method: "POST", headers: { "x-payment": proofB64({ x402Version: 1, network: "solana-mainnet-beta", reference: attacker.token, payload: { signature: s } }) }, query: {}, url: "/api/x402-suite",
      body: { product: "auto", op: "compress", bytes: 20e9, data_class: "text", email: "attacker@example.com" } });
    assert.equal(out.status, 402, "attacker's reference id is not in the buyer's memo");
    assert.match(JSON.stringify(out.json), /payment_reference_missing_from_tx/);
  } finally { globalThis.fetch = realFetch; }
});

// ---------- Base (x402-products) ----------

function padTopic(addr) {
  return "0x" + addr.toLowerCase().replace(/^0x/, "").padStart(64, "0");
}
function baseReceipt({ amount, to = BASE_PAY_TO }) {
  return {
    status: "0x1",
    logs: [{
      address: BASE_ASSET,
      topics: [TRANSFER_TOPIC, padTopic("0x2222222222222222222222222222222222222222"), padTopic(to)],
      data: "0x" + amount.toString(16),
    }],
  };
}

async function products402(email) {
  const out = await call(products, { method: "POST", headers: {}, query: {}, url: "/api/x402-products",
    body: { sku: "rider-solo", email } });
  assert.equal(out.status, 402, JSON.stringify(out.json).slice(0, 200));
  const base = (out.json.accepts || []).find((a) => String(a.network).includes("8453"));
  const need = BigInt(base.maxAmountRequired);
  const token = base.extra.reference;
  assert.ok(token, "402 must carry a signed reference");
  return { need, token, ref: decodeRef(token).ref };
}

test("M3: Base hash without a reference, and with a reference absent from tx input, are both refused; with it, it pays", async () => {
  const { need, token, ref } = await products402("buyer@example.com");
  const h = "0xab" + "11".padStart(62, "0");
  let inputHex = "0xdeadbeef";
  globalThis.fetch = async (_url, opts) => {
    const { method, params } = JSON.parse(opts.body);
    if (method === "eth_getTransactionReceipt") return { json: async () => ({ result: baseReceipt({ amount: need }) }) };
    if (method === "eth_getTransactionByHash") return { json: async () => ({ result: { input: inputHex, hash: params[0] } }) };
    throw new Error("unexpected " + method);
  };
  const buy = (proof) => call(products, { method: "POST", headers: { "x-payment": proofB64(proof) }, query: {}, url: "/api/x402-products",
    body: { sku: "rider-solo", email: "buyer@example.com" } });
  try {
    const noRef = await buy({ x402Version: 1, network: "eip155:8453", payload: { transaction: h } });
    assert.equal(noRef.status, 402);
    assert.match(JSON.stringify(noRef.json), /payment_reference_required/);
    const noInput = await buy({ x402Version: 1, network: "eip155:8453", reference: token, payload: { transaction: h } });
    assert.equal(noInput.status, 402);
    assert.match(JSON.stringify(noInput.json), /payment_reference_not_in_tx/);
    inputHex = "0x" + ref;
    const ok = await buy({ x402Version: 1, network: "eip155:8453", reference: token, payload: { transaction: h } });
    assert.equal(ok.status, 200, JSON.stringify(ok.json).slice(0, 300));
  } finally { globalThis.fetch = realFetch; }
});
