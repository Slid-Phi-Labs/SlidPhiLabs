/** L3 (security review Dec 12, 2026): error messages leaked internal paths
 * and upstream errors to clients. Fixed sites return a stable code plus a
 * request_id; the exception text goes to the server log only (the
 * established logInternal pattern from http-fail.mjs). Every test below
 * injects an upstream error carrying a CANARY path string and asserts the
 * client response never contains it. Fake keys/URLs only; no network —
 * global fetch is stubbed per test and restored after.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const CANARY = "CANARY-L3-/data/secret/auth-secret.txt";
const HERE = dirname(fileURLToPath(import.meta.url));
const realFetch = globalThis.fetch;

function mockRes() {
  let body = "";
  const res = {
    statusCode: 200, headers: {},
    setHeader(k, v) { this.headers[String(k).toLowerCase()] = String(v); },
    getHeader(k) { return this.headers[String(k).toLowerCase()]; },
    end(d) { if (d !== undefined) body += String(d); },
  };
  return { res, text: () => body, json: () => JSON.parse(body) };
}

test("L3 payments: Stripe failure returns checkout_failed + request_id, never the upstream message", async () => {
  process.env.STRIPE_SECRET_KEY = "sk_test_l3fake";
  globalThis.fetch = async () => { throw new Error(`stripe exploded ${CANARY}`); };
  try {
    const { default: handler } = await import("./payments.js");
    const m = mockRes();
    await handler({ method: "POST", headers: { host: "www.slidphilabs.com" }, query: {}, body: { amount_cents: 5000, name: "L3 probe" } }, m.res);
    assert.equal(m.res.statusCode, 502);
    assert.equal(m.json().error, "checkout_failed");
    assert.equal(typeof m.json().request_id, "string");
    assert.ok(!m.text().includes(CANARY), "upstream text must not reach the client");
  } finally { globalThis.fetch = realFetch; delete process.env.STRIPE_SECRET_KEY; }
});

test("L3 rent-game: Stripe checkout failure returns a generic 503, never the upstream message", async () => {
  process.env.STRIPE_SECRET_KEY = "sk_test_l3fake";
  globalThis.fetch = async () => { throw new Error(`stripe exploded ${CANARY}`); };
  try {
    const { default: handler } = await import("./rent-game.js");
    const m = mockRes();
    await handler({ method: "POST", headers: { host: "www.slidphilabs.com" }, query: {}, body: { action: "checkout", sku: "trugame-rent-week" } }, m.res);
    assert.equal(m.res.statusCode, 503);
    assert.equal(m.json().error, "checkout_unavailable");
    assert.ok(!m.text().includes(CANARY));
  } finally { globalThis.fetch = realFetch; delete process.env.STRIPE_SECRET_KEY; }
});

test("L3 x402-suite: RPC sendTransaction failure returns a stable reason, never the RPC text", async () => {
  const dir = (await import("node:fs")).mkdtempSync((await import("node:os")).tmpdir() + "/l3-");
  process.env.AUTH_DIR = dir;
  process.env.X402_PAY_TO = "PayToWallet11111111111111111111111111111111";
  process.env.X402_ASSET = "USDCMint1111111111111111111111111111111111";
  process.env.X402_NETWORK = "solana-mainnet-beta";
  process.env.SOLANA_RPC_URL = "https://rpc.example.invalid";
  process.env.X402_DEV_BYPASS = "0";
  process.env.X402_CLAIM_SECRET = "l3-fake-claim-secret";
  delete process.env.X402_PAY_TO_BASE;
  delete process.env.NOTION_TOKEN;
  globalThis.fetch = async (_u, opts) => {
    const { method } = JSON.parse(opts.body);
    if (method === "sendTransaction") throw new Error(`rpc exploded ${CANARY}`);
    throw new Error("unexpected rpc " + method);
  };
  try {
    const { default: handler } = await import("./x402-suite.js");
    const proof = Buffer.from(JSON.stringify({ x402Version: 1, network: "solana-mainnet-beta", payload: { serializedTransaction: "AAAA" } })).toString("base64");
    const m = mockRes();
    await handler({ method: "POST", headers: { "x-payment": proof }, query: {}, url: "/api/x402-suite", body: { product: "auto", op: "compress", bytes: 20e9, data_class: "text" } }, m.res);
    assert.equal(m.res.statusCode, 402);
    assert.equal(m.json().detail, "send_transaction_failed");
    assert.ok(!m.text().includes(CANARY));
  } finally { globalThis.fetch = realFetch; }
});

test("L3 gateway lib + solana verifier: upstream details never leave the lib", async () => {
  const { settleStripeRail } = await import("./lib/payment-gateway.mjs");
  const r = await settleStripeRail({
    protocol: "mpp", credential: "spt_l3fake", sku: "gc-day", amount_cents: 5000,
    env: { STRIPE_SECRET_KEY: "sk_test_l3fake", GW_MPP_ENABLED: "1" },
    fetchImpl: async () => { throw new Error(`fetch exploded ${CANARY}`); },
  });
  assert.equal(r.reason, "stripe_unreachable");
  assert.ok(!JSON.stringify(r).includes(CANARY));
  assert.equal(r.detail, undefined);

  const { verifyReceipt } = await import("./lib/solana-verify.mjs");
  const v = await verifyReceipt(
    { signature: "A".repeat(88), expected: { amount_cents: 100, mint: "So11111111111111111111111111111111111111112", destination: "11111111111111111111111111111111" } },
    { getTransaction: async () => { throw new Error(`rpc exploded ${CANARY}`); } },
  );
  assert.equal(v.error, "verifier_failed");
  assert.equal(v.detail, "upstream_rpc_error");
  assert.ok(!JSON.stringify(v).includes(CANARY));
});

test("L3 join-work: Notion error body never reaches the client response", async () => {
  process.env.NOTION_TOKEN = "secret_l3fake";
  globalThis.fetch = async () => ({ ok: false, status: 500, text: async () => `notion exploded ${CANARY}` });
  try {
    const { default: handler } = await import("./join-work.js");
    const m = mockRes();
    const seed = "a".repeat(33);
    await handler({ method: "POST", headers: { host: "www.slidphilabs.com", "x-forwarded-for": "203.0.113.99" }, query: {}, body: { name: "L3", intent: "probe the log shape", seed } }, m.res);
    assert.equal(m.res.statusCode, 200);
    assert.equal(m.json().log.reason, "notion_500");
    assert.ok(!m.text().includes(CANARY));
  } finally { globalThis.fetch = realFetch; delete process.env.NOTION_TOKEN; }
});

test("L3 quikgater ping: fetch failures report reachability only", async () => {
  const { ping } = await import("./quikgater.js");
  const r = await ping("http://127.0.0.1:1/unreachable");
  assert.equal(r.ok, false);
  assert.equal(r.error, "unreachable");
  assert.ok(!JSON.stringify(r).includes("127.0.0.1"));
});

test("L3 regression guards: fixed sites use logInternal / stable codes, old leak strings are gone", () => {
  const read = (f) => readFileSync(join(HERE, f), "utf8");
  const server = read("../server.mjs");
  assert.ok(server.includes('error: "internal"'));
  assert.ok(server.includes("logInternal(req, url.pathname, e)"));
  assert.ok(!server.includes("error: String(e.message || e)"));
  assert.ok(read("payments.js").includes('error: "checkout_failed"'));
  assert.ok(!read("payments.js").includes("error: e.message"));
  assert.ok(!read("payments.js").includes("warning: e.message"));
  assert.ok(read("eval-card.js").includes("logInternal(req, \"eval-card\", e)"));
  assert.ok(!read("eval-card.js").includes("detail: String("));
  assert.ok(read("stripe-webhook.js").includes('error: "subs_book_error"'));
  assert.ok(read("rent-game.js").includes('error: "checkout_unavailable"'));
  assert.ok(!read("rent-game.js").includes("message: e.message"));
  assert.ok(read("mcp.js").includes('"internal_error"'));
  assert.ok(!read("mcp.js").includes("e.message || String(e)"));
  assert.ok(!read("x402-products.js").includes("reason: `sendTransaction"));
  assert.ok(!read("x402-suite.js").includes("reason: `sendTransaction"));
  assert.ok(!read("join-work.js").includes("detail: t.slice"));
  assert.ok(read("payment-gateway.js").includes("logInternal(req, \"payment-gateway\", e)"));
});
