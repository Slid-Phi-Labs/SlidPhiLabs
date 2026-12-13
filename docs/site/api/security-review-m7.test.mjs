/** M7 tests (security review Dec 12, 2026): lab accounts —
 * rate limits, async scrypt, old-password-always, revocable
 * 30-day tokens, no tokens in URLs. Fake secret, tmp dir only. */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "m7-auth-"));
const savedEnv = { ...process.env };

before(() => {
  process.env.AUTH_DIR = dir;
  process.env.AUTH_SECRET = "test-auth-secret-m7-long-enough";
});
after(() => { process.env = { ...savedEnv }; });

const auth = await import("./lib/lab-auth.mjs");
const handler = (await import("./auth.js")).default;

function mockRes() {
  let body = "";
  return {
    res: { statusCode: 200, headers: {}, setHeader(k, v) { this.headers[String(k).toLowerCase()] = String(v); }, end(d) { if (d !== undefined) body += String(d); } },
    json: () => JSON.parse(body),
  };
}
const call = async (req) => {
  const m = mockRes();
  await handler(req, m.res);
  return { status: m.res.statusCode, json: m.json() };
};
const ipReq = (ip, body, headers = {}) => ({
  method: "POST", headers: { "x-forwarded-for": `203.0.113.1, ${ip}`, ...headers },
  query: {}, url: "/api/auth", body,
});

test("M7: signup/login are async (scrypt off the event loop) and concurrent logins both work", async () => {
  const created = auth.signup({ email: "async@example.com", password: "password-123" });
  assert.equal(typeof created.then, "function", "signup must return a promise (async scrypt)");
  await created;
  const [a, b] = await Promise.all([
    auth.login({ email: "async@example.com", password: "password-123" }),
    auth.login({ email: "async@example.com", password: "password-123" }),
  ]);
  assert.ok(a.token && b.token);
});

test("M7: login attempts are rate-limited per IP (11th -> 429); another IP is unaffected", async () => {
  const ip = "198.51.100.41";
  for (let i = 0; i < 10; i++) {
    const attempt = await call(ipReq(ip, { action: "login", email: "nobody@example.com", password: "wrong-password-1" }));
    assert.equal(attempt.status, 401, `attempt ${i + 1} should be 401, got ${attempt.status}`);
  }
  // 11th attempt exceeds the 10/min limit.
  const limited = await call(ipReq(ip, { action: "login", email: "nobody@example.com", password: "wrong-password-1" }));
  assert.equal(limited.status, 429, JSON.stringify(limited.json).slice(0, 200));
  assert.equal(limited.json.error, "rate_limited");
  const other = await call(ipReq("198.51.100.42", { action: "login", email: "nobody@example.com", password: "wrong-password-1" }));
  assert.equal(other.status, 401);
});

test("M7: a valid token alone cannot change the password; with the old password it can, and old tokens die", async () => {
  await auth.signup({ email: "pw@example.com", password: "old-password-1" });
  const logged = await auth.login({ email: "pw@example.com", password: "old-password-1" });
  assert.ok(logged.token);

  const tokenOnly = await auth.changePassword({ token: `Bearer ${logged.token}`, new_password: "attacker-password-9" });
  assert.equal(tokenOnly.error, "bad_login");
  assert.equal(tokenOnly.status, 401);
  // The password is unchanged.
  assert.ok((await auth.login({ email: "pw@example.com", password: "old-password-1" })).token);

  const withOld = await auth.changePassword({ token: `Bearer ${logged.token}`, old_password: "old-password-1", new_password: "new-password-2" });
  assert.ok(withOld.user);
  assert.ok(withOld.token);
  // The pre-change token is revoked by the password change.
  assert.equal(auth.readToken(logged.token), null);
  assert.equal(auth.meFromAuth(`Bearer ${logged.token}`), null);
  // The fresh token works.
  assert.equal(auth.meFromAuth(`Bearer ${withOld.token}`).email, "pw@example.com");
});

test("M7: revoke/logout kills the token; a fresh login mints a working one", async () => {
  const logged = await auth.login({ email: "pw@example.com", password: "new-password-2" });
  const revoked = await call(ipReq("198.51.100.43", { action: "revoke" }, { authorization: `Bearer ${logged.token}` }));
  assert.equal(revoked.status, 200, JSON.stringify(revoked.json).slice(0, 200));
  assert.equal(auth.readToken(logged.token), null);
  const me = await call({ method: "GET", headers: { authorization: `Bearer ${logged.token}` }, query: {}, url: "/api/auth" });
  assert.equal(me.status, 401);
  const fresh = await auth.login({ email: "pw@example.com", password: "new-password-2" });
  assert.ok(auth.meFromAuth(`Bearer ${fresh.token}`));
});

test("M7: GET ?token= is ignored — header only", async () => {
  const logged = await auth.login({ email: "pw@example.com", password: "new-password-2" });
  const viaQuery = await call({ method: "GET", headers: {}, query: { token: logged.token }, url: "/api/auth" });
  assert.equal(viaQuery.status, 401, "a token in the URL must not authenticate");
  const viaHeader = await call({ method: "GET", headers: { authorization: `Bearer ${logged.token}` }, query: {}, url: "/api/auth" });
  assert.equal(viaHeader.status, 200);
  assert.equal(viaHeader.json.user.email, "pw@example.com");
});
