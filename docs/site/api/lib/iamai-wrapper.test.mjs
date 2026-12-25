import test from "node:test";
import assert from "node:assert/strict";
import { signIamai, verifyIamai, dispatchIamai, ReplayCache, RateLimiter, IAMAI_PATH } from "./iamai-wrapper.mjs";

const SECRET = "test-secret-not-real";
function signed(body, { ts = Math.floor(Date.now() / 1000), callId = "call-1", secret = SECRET } = {}) {
  const raw = typeof body === "string" ? body : JSON.stringify(body);
  return {
    raw,
    headers: {
      "x-iamai-signature": signIamai(secret, { timestamp: String(ts), callId, body: raw }),
      "x-iamai-timestamp": String(ts),
      "x-iamai-call-id": callId,
    },
  };
}

test("valid signature passes", () => {
  const { raw, headers } = signed({ op: "check", source: "print(1)" });
  assert.equal(verifyIamai({ headers, rawBody: raw, secrets: [SECRET], replay: new ReplayCache() }).ok, true);
});
test("bad signature, tampered body, wrong path rejected", () => {
  const { raw, headers } = signed({ op: "check" });
  assert.equal(verifyIamai({ headers, rawBody: raw + " ", secrets: [SECRET] }).error, "bad_signature");
  assert.equal(verifyIamai({ headers, rawBody: raw, pathAndQuery: "/api/other", secrets: [SECRET] }).error, "bad_signature");
});
test("stale and future timestamps rejected", () => {
  const old = signed({}, { ts: Math.floor(Date.now() / 1000) - 301 });
  assert.equal(verifyIamai({ headers: old.headers, rawBody: old.raw, secrets: [SECRET] }).error, "stale_timestamp");
  const fut = signed({}, { ts: Math.floor(Date.now() / 1000) + 301 });
  assert.equal(verifyIamai({ headers: fut.headers, rawBody: fut.raw, secrets: [SECRET] }).error, "stale_timestamp");
});
test("replay call-id rejected, rotation secret accepted", () => {
  const replay = new ReplayCache();
  const a = signed({}, { callId: "dup" });
  assert.equal(verifyIamai({ headers: a.headers, rawBody: a.raw, secrets: [SECRET], replay }).ok, true);
  assert.equal(verifyIamai({ headers: a.headers, rawBody: a.raw, secrets: [SECRET], replay }).error, "replay_call_id");
  const b = signed({}, { callId: "rot", secret: "old-secret" });
  assert.equal(verifyIamai({ headers: b.headers, rawBody: b.raw, secrets: [SECRET, "old-secret"], replay: new ReplayCache() }).ok, true);
});
test("missing headers and unconfigured secret fail closed", () => {
  assert.equal(verifyIamai({ headers: {}, rawBody: "{}", secrets: [SECRET] }).status, 401);
  assert.equal(verifyIamai({ headers: {}, rawBody: "{}", secrets: [] }).status, 503);
});
test("rate and concurrency caps", () => {
  const rl = new RateLimiter({ max: 2, concurrency: 1 });
  const s1 = rl.tryAcquire("1.2.3.4"); assert.equal(s1.ok, true);
  assert.equal(rl.tryAcquire("1.2.3.4").reason, "concurrency_limit");
  s1.release();
  const s2 = rl.tryAcquire("1.2.3.4"); s2.release();
  assert.equal(rl.tryAcquire("1.2.3.4").reason, "rate_limit");
});
test("allowlist only check and warrant_verify", async () => {
  for (const op of ["signup", "spl_warrant_issue", "compress", "", undefined]) {
    const out = await dispatchIamai({ op }, { dispatchCheck: async () => ({}), verifyWarrantFn: () => ({ ok: true }) });
    assert.equal(out.status, 400);
  }
});
test("warrant_verify valid/invalid both completed 2xx, token never echoed", async () => {
  const ok = await dispatchIamai({ op: "warrant_verify", warrant: "SECRET-TOKEN", host: "example.com", usd: 0.05 },
    { verifyWarrantFn: () => ({ ok: true, warrant: { id: "w1" } }), dispatchCheck: async () => ({}) });
  assert.equal(ok.status, 200); assert.equal(ok.body.valid, true);
  assert.ok(!JSON.stringify(ok).includes("SECRET-TOKEN"));
  const bad = await dispatchIamai({ op: "warrant_verify", warrant: "SECRET-TOKEN" },
    { verifyWarrantFn: () => ({ ok: false, reason: "expired" }), dispatchCheck: async () => ({}) });
  assert.equal(bad.status, 200); assert.equal(bad.body.valid, false);
});
test("check success 2xx, upstream 402/timeout non-2xx", async () => {
  const ok = await dispatchIamai({ op: "check", source: "print(2+3)" },
    { dispatchCheck: async () => ({ status: 200, stdout: "5\n", store: "https://internal" }), verifyWarrantFn: () => ({}) });
  assert.equal(ok.status, 200); assert.equal(ok.body.stdout, "5\n"); assert.ok(!("store" in ok.body));
  const pay = await dispatchIamai({ op: "check", source: "x" },
    { dispatchCheck: async () => ({ status: 402 }), verifyWarrantFn: () => ({}) });
  assert.equal(pay.status, 502);
  const slow = await dispatchIamai({ op: "check", source: "x" },
    { dispatchCheck: () => new Promise(() => {}), verifyWarrantFn: () => ({}), timeoutMs: 20 });
  assert.equal(slow.status, 502); assert.equal(slow.body.error, "upstream_timeout");
});
test("path constant", () => assert.equal(IAMAI_PATH, "/api/iamai/agent-check"));
