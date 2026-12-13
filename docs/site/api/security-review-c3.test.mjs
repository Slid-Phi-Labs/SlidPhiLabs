/** C3 tests (security review Dec 12, 2026): /api/x402-products Base path
 * must accept exactly one tx hash, lowercase it, and mark it spent
 * before granting anything — case/order variants must not reuse a
 * payment. Fake Base RPC only; no network, no real keys.
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "c3-verify-"));
process.env.AUTH_DIR = dir;
process.env.X402_PAY_TO_BASE = "0x1111111111111111111111111111111111111111";
process.env.X402_ASSET_BASE = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
process.env.BASE_RPC_URL = "https://rpc.example.invalid";
process.env.X402_CLAIM_SECRET = "test-claim-secret";
process.env.X402_DEV_BYPASS = "0";
delete process.env.X402_PAY_TO;
delete process.env.NOTION_TOKEN;

const PAY_TO = process.env.X402_PAY_TO_BASE.toLowerCase();
const ASSET = process.env.X402_ASSET_BASE.toLowerCase();
const TRANSFER_TOPIC = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

const handler = (await import("./x402-products.js")).default;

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

function padTopic(addr) {
  return "0x" + addr.toLowerCase().replace(/^0x/, "").padStart(64, "0");
}

/** Receipt paying `amount` USDC to `to` (default: configured payTo). */
function receipt({ to = PAY_TO, asset = ASSET, amount, status = "0x1" }) {
  return {
    status,
    logs: [{
      address: asset,
      topics: [TRANSFER_TOPIC, padTopic("0x2222222222222222222222222222222222222222"), padTopic(to)],
      data: "0x" + amount.toString(16),
    }],
  };
}

let rpcCalls = [];
let currentRef = "";
function installRpc(receiptsByHash) {
  rpcCalls = [];
  globalThis.fetch = async (_url, opts) => {
    const { method, params } = JSON.parse(opts.body);
    rpcCalls.push(method);
    if (method === "eth_getTransactionByHash") {
      // M3: the fake tx carries the current challenge reference in its
      // input data, as an EIP-3009 nonce would.
      return { json: async () => ({ result: { input: "0x" + currentRef } }) };
    }
    assert.equal(method, "eth_getTransactionReceipt");
    const h = String(params[0]).toLowerCase();
    return { json: async () => ({ result: receiptsByHash[h] ?? null }) };
  };
}

/** M3: fetch a fresh signed per-challenge reference from a 402. */
async function freshReference() {
  const m = mockRes();
  await handler({ method: "POST", headers: {}, query: {}, url: "/api/x402-products",
    body: { sku: "rider-solo", email: "buyer@example.com" } }, m.res);
  assert.equal(m.res.statusCode, 402);
  const base = (m.json().accepts || []).find((a) => String(a.network).includes("8453"));
  const token = base?.extra?.reference;
  assert.ok(token, "402 must carry a signed reference");
  const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"));
  return { token, ref: payload.ref };
}

async function quoteNeed() {
  const m = mockRes();
  await handler({ method: "POST", headers: {}, query: {}, url: "/api/x402-products",
    body: { sku: "rider-solo" } }, m.res);
  assert.equal(m.res.statusCode, 402, JSON.stringify(m.json()).slice(0, 200));
  const base = (m.json().accepts || []).find((a) => String(a.network).includes("8453"));
  assert.ok(base, "base accept present");
  return BigInt(base.maxAmountRequired);
}

async function buy(payload) {
  const { token, ref } = await freshReference();
  currentRef = ref;
  const m = mockRes();
  await handler({ method: "POST", headers: { "x-payment": proofB64({ x402Version: 1, network: "eip155:8453", reference: token, payload }) }, query: {}, url: "/api/x402-products",
    body: { sku: "rider-solo", email: "buyer@example.com" } }, m.res);
  return { status: m.res.statusCode, json: m.json() };
}

const NEED = await quoteNeed();
let hashN = 0;
const freshHash = () => {
  hashN += 1;
  // Embed hex letters so case variants are real (digits alone have no case).
  return "0xab" + hashN.toString(16).padStart(62, "0");
};
// mixed-case hash helper: uppercase hex letters only
const mixed = (h) => "0x" + h.slice(2).replace(/[a-f]/g, (c) => c.toUpperCase());

test("C3: one valid hash buys once; lowercase/uppercase/case-variant replays are all 409", async () => {
  const h = mixed(freshHash());
  installRpc({ [h.toLowerCase()]: receipt({ amount: NEED }) });
  const first = await buy({ transaction: h });
  assert.equal(first.status, 200, JSON.stringify(first.json).slice(0, 300));
  assert.equal(first.json.payment.transaction, h.toLowerCase(), "spent key is the lowercased hash");

  const lower = await buy({ transaction: h.toLowerCase() });
  assert.equal(lower.status, 409);
  const upper = await buy({ transaction: h.toUpperCase().replace("0X", "0x") });
  assert.equal(upper.status, 409);
  const again = await buy({ transaction: h });
  assert.equal(again.status, 409);
});

test("C3: a LIST of hashes is refused even when the sum covers the price — and neither hash is consumed", async () => {
  const h1 = freshHash();
  const h2 = freshHash();
  installRpc({ [h1]: receipt({ amount: NEED }), [h2]: receipt({ amount: NEED }) });
  const list = await buy({ transactions: [h1, h2] });
  assert.equal(list.status, 402, JSON.stringify(list.json).slice(0, 300));
  assert.match(JSON.stringify(list.json), /exactly one/);

  // Order swap is refused too, and the single hashes still work after.
  const swapped = await buy({ transactions: [h2, h1] });
  assert.equal(swapped.status, 402);
  const solo = await buy({ transaction: h1 });
  assert.equal(solo.status, 200, "refused list must not consume its hashes");
});

test("C3: single + list together is refused; duplicate of one hash in a list is refused", async () => {
  const h1 = freshHash();
  const h2 = freshHash();
  installRpc({ [h1]: receipt({ amount: NEED }), [h2]: receipt({ amount: NEED }) });
  assert.equal((await buy({ transaction: h1, transactions: [h2] })).status, 402);
  assert.equal((await buy({ transactions: [h1, h1] })).status, 402);
  // Neither refusal consumed h1.
  assert.equal((await buy({ transaction: h1 })).status, 200);
});

test("C3: receipt-loop checks intact — wrong recipient and insufficient amount still rejected", async () => {
  const wrongTo = freshHash();
  installRpc({ [wrongTo]: receipt({ to: "0x3333333333333333333333333333333333333333", amount: NEED }) });
  assert.equal((await buy({ transaction: wrongTo })).status, 402);

  const short = freshHash();
  installRpc({ [short]: receipt({ amount: NEED - 1n }) });
  const r = await buy({ transaction: short });
  assert.equal(r.status, 402);
  assert.match(JSON.stringify(r.json), /insufficient/);
});

test("C3: malformed hash is refused before any RPC spend", async () => {
  installRpc({});
  const r = await buy({ transaction: "0x1234" });
  assert.equal(r.status, 402);
  assert.equal(rpcCalls.length, 0, "malformed hash must not reach the RPC");
});
