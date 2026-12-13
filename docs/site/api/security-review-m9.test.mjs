/** M9 tests (security review Dec 12, 2026): money-costing
 * endpoints are rate-limited per IP (research via Tavily, forms
 * via Notion page creation). No captcha mechanism exists in-repo
 * — rate limiting is the implemented control; see the fix log.
 * Fake Tavily/Notion fetch only; no network, no real keys. */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";

process.env.TAVILY_API_KEY = "tvly-test-fake";
process.env.NOTION_TOKEN = "secret_test-fake-notion";
const savedEnv = { ...process.env };
after(() => { process.env = { ...savedEnv }; });

const research = (await import("./research.js")).default;
const feedback = (await import("./feedback-submit.js")).default;
const onboard = (await import("./support-onboard.js")).default;
const joinWork = (await import("./join-work.js")).default;
const trySubmit = (await import("./try-submit.js")).default;
const pppJob = (await import("./ppp-job.js")).default;

function mockRes() {
  let body = "";
  return {
    res: { statusCode: 200, headers: {}, setHeader(k, v) { this.headers[String(k).toLowerCase()] = String(v); }, end(d) { if (d !== undefined) body += String(d); } },
    json: () => { try { return JSON.parse(body); } catch { return { _raw: body }; } },
  };
}
const call = async (handler, req) => {
  const m = mockRes();
  await handler(req, m.res);
  return { status: m.res.statusCode, json: m.json() };
};
const ipReq = (ip, body, extra = {}) => ({
  method: "POST", headers: { "x-forwarded-for": `203.0.113.1, ${ip}` },
  query: {}, url: "/api/x", body, ...extra,
});

let fetchCalls = 0;
const realFetch = globalThis.fetch;
before(() => {
  globalThis.fetch = async (url) => {
    fetchCalls += 1;
    const u = String(url);
    if (u.includes("tavily")) {
      return { ok: true, status: 200, json: async () => ({ results: [{ title: "t", url: "https://example.com", content: "c" }] }) };
    }
    return { ok: true, status: 200, json: async () => ({ id: "notion-page-1" }), text: async () => "{}" };
  };
});
after(() => { globalThis.fetch = realFetch; });

test("M9: research — 30 Tavily calls pass, 31st is 429 with no Tavily call; another IP works", async () => {
  const ip = "198.51.100.51";
  fetchCalls = 0;
  for (let i = 0; i < 30; i++) {
    const r = await call(research, ipReq(ip, { query: "test query" }));
    assert.equal(r.status, 200, JSON.stringify(r.json).slice(0, 200));
  }
  assert.equal(fetchCalls, 30);
  const limited = await call(research, ipReq(ip, { query: "test query" }));
  assert.equal(limited.status, 429);
  assert.equal(limited.json.error, "rate_limited");
  assert.equal(fetchCalls, 30, "rate-limited request must not call Tavily");
  const other = await call(research, ipReq("198.51.100.52", { query: "test query" }));
  assert.equal(other.status, 200);
});

async function formLimitCase(name, handler, ip, body, expectStatus) {
  fetchCalls = 0;
  for (let i = 0; i < 10; i++) {
    const r = await call(handler, ipReq(ip, body));
    assert.equal(r.status, expectStatus, `${name} attempt ${i + 1}: got ${r.status} ${JSON.stringify(r.json).slice(0, 200)}`);
  }
  const callsBefore = fetchCalls;
  assert.ok(callsBefore >= 10, `${name} should have made Notion calls, got ${callsBefore}`);
  const limited = await call(handler, ipReq(ip, body));
  assert.equal(limited.status, 429, `${name}: expected 429, got ${limited.status}`);
  assert.equal(fetchCalls, callsBefore, `${name}: rate-limited request must not call Notion`);
  const other = await call(handler, ipReq("198.51.100.99", body));
  assert.equal(other.status, expectStatus, `${name} other IP should pass`);
}

test("M9: feedback-submit — 10/hour per IP", async () => {
  await formLimitCase("feedback-submit", feedback, "198.51.100.61",
    { kind: "comment", name: "Tester", message: "hello world, this is feedback" }, 200);
});

test("M9: support-onboard — 10/hour per IP", async () => {
  await formLimitCase("support-onboard", onboard, "198.51.100.62",
    { email: "buyer@example.com", session_id: "cs_test_1" }, 200);
});

test("M9: join-work POST — 10/hour per IP; GET verification is not limited", async () => {
  const body = { name: "Tester", intent: "join the work", seed: "s".repeat(33) };
  await formLimitCase("join-work", joinWork, "198.51.100.63", body, 200);
  // GET stays unmetered even after the POST limit is hit.
  const get = await call(joinWork, { method: "GET", headers: {}, query: {}, url: "/api/join-work?token=SPL-JOIN-" + "a".repeat(32) });
  assert.equal(get.status, 200);
});

test("M9: try-submit — 10/hour per IP", async () => {
  await formLimitCase("try-submit", trySubmit, "198.51.100.64",
    { name: "Tester", email: "t@example.com", path: "review", reviewUrl: "https://example.com/post", note: "hi" }, 200);
});

test("M9: ppp-job — 10/hour per IP", async () => {
  await formLimitCase("ppp-job", pppJob, "198.51.100.65",
    { email: "buyer@example.com", detail: "project metadata here" }, 200);
});
