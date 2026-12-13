/** C2 tests (security review Dec 12, 2026): /api/x402-suite Solana
 * verification must inspect the transaction (recipient/mint/amount)
 * and never accept an unconfirmed payment. Fake RPC only — the handler
 * calls global fetch for Solana RPC; no network, no real keys.
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "c2-verify-"));
process.env.AUTH_DIR = dir;
process.env.X402_PAY_TO = "PayToWallet11111111111111111111111111111111";
process.env.X402_ASSET = "USDCMint1111111111111111111111111111111111";
process.env.X402_NETWORK = "solana-mainnet-beta";
process.env.SOLANA_RPC_URL = "https://rpc.example.invalid";
process.env.X402_DEV_BYPASS = "0";
process.env.X402_CLAIM_SECRET = "test-claim-secret-c2-m3-long-enough";
delete process.env.X402_PAY_TO_BASE;
delete process.env.NOTION_TOKEN;

const PAY_TO = process.env.X402_PAY_TO;
const MINT = process.env.X402_ASSET;
const ATTACKER = "AttackerWallet1111111111111111111111111111";
const OTHER_MINT = "OtherMint111111111111111111111111111111111";

const handler = (await import("./x402-suite.js")).default;

function mockRes() {
  let body = "";
  return {
    res: { statusCode: 200, headers: {}, setHeader(k, v) { this.headers[String(k).toLowerCase()] = String(v); }, end(d) { if (d !== undefined) body += String(d); } },
    json: () => JSON.parse(body),
  };
}

function proofB64(proof) {
  return Buffer.from(JSON.stringify(proof)).toString("base64");
}

/** Build a getTransaction envelope paying `amount` of `mint` to `to`.
 * With `ref`, adds a memo instruction carrying the reference id (M3). */
function txEnvelope({ to, mint, amount, ref, from = "Payer11111111111111111111111111111111111" }) {
  const env = {
    meta: {
      err: null,
      preTokenBalances: [{ accountIndex: 1, mint, owner: to, uiTokenAmount: { amount: "0" } }],
      postTokenBalances: [{ accountIndex: 1, mint, owner: to, uiTokenAmount: { amount: String(amount) } }],
    },
    transaction: { message: { accountKeys: [from, to], instructions: [] } },
  };
  if (ref) {
    env.transaction.message.instructions.push({
      programId: "MemoSq4gqABAXKb96qnH8TysNcWxMyWC5XgDLGmfcHr",
      parsed: { info: { memo: `spl-x402:${ref}` } },
    });
  }
  return env;
}

/**
 * Install a fake RPC. `scenarios` maps signature -> { statuses, tx }.
 * sendTransaction returns the signature named by `sendSig`, or throws
 * when `sendError` is set. Records every method called.
 */
function installRpc({ sendSig, sendError = null, statuses, txBySig = {} }) {
  const calls = [];
  const statusQueue = [...statuses];
  globalThis.fetch = async (_url, opts) => {
    const { method, params } = JSON.parse(opts.body);
    calls.push(method);
    if (method === "sendTransaction") {
      if (sendError) throw new Error(sendError);
      return { json: async () => ({ result: sendSig }) };
    }
    if (method === "getSignatureStatuses") {
      const next = statusQueue.length ? statusQueue.shift() : statusQueue[statusQueue.length - 1];
      return { json: async () => ({ result: { value: [next] } }) };
    }
    if (method === "getTransaction") {
      const sig = params[0];
      return { json: async () => ({ result: txBySig[sig] ?? null }) };
    }
    throw new Error("unexpected rpc " + method);
  };
  return calls;
}

const CONFIRMED = { confirmationStatus: "confirmed", err: null };
const UNCONFIRMED = { confirmationStatus: null, err: null };

async function quoteNeed() {
  // No payment -> 402 with accepts; read the Solana maxAmountRequired.
  const m = mockRes();
  await handler({ method: "POST", headers: {}, query: {}, url: "/api/x402-suite",
    body: { product: "auto", op: "compress", bytes: 20e9, data_class: "text" } }, m.res);
  assert.equal(m.res.statusCode, 402, JSON.stringify(m.json()).slice(0, 200));
  const sol = (m.json().accepts || []).find((a) => String(a.network).includes("solana"));
  assert.ok(sol, "solana accept present");
  return BigInt(sol.maxAmountRequired);
}

/** M3: fetch a fresh signed per-challenge reference (and its id) from
 * a 402, for signature-only proofs. */
async function freshReference() {
  const m = mockRes();
  await handler({ method: "POST", headers: {}, query: {}, url: "/api/x402-suite",
    body: { product: "auto", op: "compress", bytes: 20e9, data_class: "text" } }, m.res);
  assert.equal(m.res.statusCode, 402);
  const sol = (m.json().accepts || []).find((a) => String(a.network).includes("solana"));
  const token = sol?.extra?.reference;
  assert.ok(token, "402 must carry a signed reference");
  const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"));
  return { token, ref: payload.ref };
}

async function pay({ proof, calls }) {
  const m = mockRes();
  await handler({ method: "POST", headers: { "x-payment": proofB64(proof) }, query: {}, url: "/api/x402-suite",
    body: { product: "auto", op: "compress", bytes: 20e9, data_class: "text" } }, m.res);
  return { status: m.res.statusCode, json: m.json(), calls };
}

const NEED = await quoteNeed();
let sigN = 0;
const sig = () => `Sig${++sigN}AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA`;

test("C2: valid confirmed payment to payTo for the full amount is accepted", async () => {
  const s = sig();
  installRpc({ sendSig: s, statuses: [CONFIRMED], txBySig: { [s]: txEnvelope({ to: PAY_TO, mint: MINT, amount: NEED }) } });
  const r = await pay({ proof: { x402Version: 1, network: "solana-mainnet-beta", payload: { serializedTransaction: "AAAA" } } });
  assert.equal(r.status, 200, JSON.stringify(r.json).slice(0, 300));
  assert.ok(r.json.job_id);
});

test("C2: confirmed tx to the WRONG recipient is rejected", async () => {
  const s = sig();
  installRpc({ sendSig: s, statuses: [CONFIRMED], txBySig: { [s]: txEnvelope({ to: ATTACKER, mint: MINT, amount: NEED }) } });
  const r = await pay({ proof: { x402Version: 1, network: "solana-mainnet-beta", payload: { serializedTransaction: "AAAA" } } });
  assert.equal(r.status, 402);
  assert.match(JSON.stringify(r.json), /insufficient/);
});

test("C2: confirmed tx for too LITTLE is rejected", async () => {
  const s = sig();
  installRpc({ sendSig: s, statuses: [CONFIRMED], txBySig: { [s]: txEnvelope({ to: PAY_TO, mint: MINT, amount: NEED - 1n }) } });
  const r = await pay({ proof: { x402Version: 1, network: "solana-mainnet-beta", payload: { serializedTransaction: "AAAA" } } });
  assert.equal(r.status, 402);
  assert.match(JSON.stringify(r.json), /insufficient/);
});

test("C2: confirmed tx in the WRONG mint is rejected", async () => {
  const s = sig();
  installRpc({ sendSig: s, statuses: [CONFIRMED], txBySig: { [s]: txEnvelope({ to: PAY_TO, mint: OTHER_MINT, amount: NEED }) } });
  const r = await pay({ proof: { x402Version: 1, network: "solana-mainnet-beta", payload: { serializedTransaction: "AAAA" } } });
  assert.equal(r.status, 402);
});

test("C2: unconfirmed payment is NEVER accepted (no optimistic accept; getTransaction not consulted)", async () => {
  const s = sig();
  const calls = installRpc({ sendSig: s, statuses: [UNCONFIRMED], txBySig: { [s]: txEnvelope({ to: PAY_TO, mint: MINT, amount: NEED }) } });
  const r = await pay({ proof: { x402Version: 1, network: "solana-mainnet-beta", payload: { serializedTransaction: "AAAA" } } });
  assert.equal(r.status, 402);
  assert.match(JSON.stringify(r.json), /confirmation pending/);
  assert.ok(!calls.includes("getTransaction"), "unconfirmed must not reach tx inspection, let alone acceptance");
});

test("C2: sendTransaction error + client signature that never confirms is rejected", async () => {
  const s = sig();
  const { token, ref } = await freshReference();
  installRpc({ sendSig: null, sendError: "blockhash not found", statuses: [UNCONFIRMED], txBySig: { [s]: txEnvelope({ to: PAY_TO, mint: MINT, amount: NEED, ref }) } });
  const r = await pay({ proof: { x402Version: 1, network: "solana-mainnet-beta", reference: token, payload: { serializedTransaction: "AAAA", signature: s } } });
  assert.equal(r.status, 402, "old code optimistically accepted this after ~6s");
});

test("C2: already-submitted tx (send error + client sig) that confirms AND pays correctly still works", async () => {
  const s = sig();
  const { token, ref } = await freshReference();
  installRpc({ sendSig: null, sendError: "already processed", statuses: [CONFIRMED], txBySig: { [s]: txEnvelope({ to: PAY_TO, mint: MINT, amount: NEED, ref }) } });
  const r = await pay({ proof: { x402Version: 1, network: "solana-mainnet-beta", reference: token, payload: { serializedTransaction: "AAAA", signature: s } } });
  assert.equal(r.status, 200, JSON.stringify(r.json).slice(0, 300));
});

test("C2: signature-only proof for a confirmed correct tx is accepted; unconfirmed sig-only is rejected", async () => {
  const s1 = sig();
  const ref1 = await freshReference();
  installRpc({ sendSig: null, statuses: [CONFIRMED], txBySig: { [s1]: txEnvelope({ to: PAY_TO, mint: MINT, amount: NEED, ref: ref1.ref }) } });
  const ok = await pay({ proof: { x402Version: 1, network: "solana-mainnet-beta", reference: ref1.token, payload: { signature: s1 } } });
  assert.equal(ok.status, 200, JSON.stringify(ok.json).slice(0, 300));

  const s2 = sig();
  const ref2 = await freshReference();
  installRpc({ sendSig: null, statuses: [UNCONFIRMED], txBySig: {} });
  const no = await pay({ proof: { x402Version: 1, network: "solana-mainnet-beta", reference: ref2.token, payload: { signature: s2 } } });
  assert.equal(no.status, 402);
});
