/** L6 (security review Dec 12, 2026): the X OAuth state secret fell back
 * to the client secret and then to the hard-coded string
 * "slid-phi-oauth-dev" — public knowledge in a public repo, so anyone
 * could forge signed state. The secret is now required from
 * X_OAUTH_COOKIE_SECRET only, fail closed. Fake secrets only; the token
 * exchange is stubbed (no X calls).
 */
import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";

const COOKIE_SECRET = "l6-fake-cookie-secret";
const CLIENT_SECRET = "l6-fake-client-secret";

function b64url(buf) {
  return Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function signState(secret) {
  const data = b64url(JSON.stringify({ v: "verifier-l6", n: "nonce-l6", exp: Date.now() + 600000 }));
  const sig = crypto.createHmac("sha256", secret).update(data).digest("base64url");
  return `${data}.${sig}`;
}

function mockRes() {
  const headers = {};
  let body = "";
  return {
    res: {
      statusCode: 200,
      setHeader(k, v) { headers[String(k).toLowerCase()] = String(v); },
      getHeader(k) { return headers[String(k).toLowerCase()]; },
      end(d) { if (d !== undefined) body += String(d); },
    },
    headers, body: () => body,
  };
}

function setEnv({ cookie, clientId = "l6-fake-client-id", clientSecret = CLIENT_SECRET }) {
  delete process.env.X_OAUTH_COOKIE_SECRET;
  delete process.env.X_CLIENT_SECRET;
  delete process.env.X_OAUTH2_CLIENT_SECRET;
  delete process.env.X_CLIENT_ID;
  delete process.env.X_OAUTH2_CLIENT_ID;
  if (cookie !== undefined) process.env.X_OAUTH_COOKIE_SECRET = cookie;
  if (clientId !== undefined) process.env.X_CLIENT_ID = clientId;
  if (clientSecret !== undefined) process.env.X_CLIENT_SECRET = clientSecret;
}

test("L6 start fails closed with no cookie secret — even when the client secret is set", async () => {
  const { default: handler } = await import("./x-oauth-start.js");
  setEnv({ cookie: undefined });
  const m = mockRes();
  await handler({ method: "GET", headers: { host: "www.slidphilabs.com" } }, m.res);
  assert.equal(m.res.statusCode, 500);
  assert.equal(JSON.parse(m.body()).error, "oauth_unavailable");
  assert.equal(m.headers.location, undefined);
  assert.equal(m.headers["set-cookie"], undefined);
});

test("L6 start signs state under the cookie secret only", async () => {
  const { default: handler } = await import("./x-oauth-start.js");
  setEnv({ cookie: COOKIE_SECRET });
  const m = mockRes();
  await handler({ method: "GET", headers: { host: "www.slidphilabs.com" } }, m.res);
  assert.equal(m.res.statusCode, 302);
  const loc = new URL(m.headers.location);
  const state = loc.searchParams.get("state");
  assert.ok(state);
  const [data, sig] = state.split(".");
  const expectCookie = crypto.createHmac("sha256", COOKIE_SECRET).update(data).digest("base64url");
  const expectClient = crypto.createHmac("sha256", CLIENT_SECRET).update(data).digest("base64url");
  assert.equal(sig, expectCookie);
  assert.notEqual(sig, expectClient);
  // The backup cookie carries the same state.
  assert.ok(String(m.headers["set-cookie"]).startsWith(`x_pkce=${state};`));
});

test("L6 callback fails closed with no cookie secret, before any exchange", async () => {
  const { default: handler } = await import("./x-oauth-callback.js");
  setEnv({ cookie: undefined });
  let fetched = false;
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => { fetched = true; throw new Error("must not exchange"); };
  try {
    const m = mockRes();
    await handler({ method: "GET", headers: { host: "www.slidphilabs.com" }, query: { code: "c", state: signState(COOKIE_SECRET) }, url: "/api/x-oauth-callback" }, m.res);
    assert.equal(m.res.statusCode, 500);
    assert.ok(m.body().includes("X_OAUTH_COOKIE_SECRET"));
    assert.equal(fetched, false);
  } finally { globalThis.fetch = realFetch; }
});

test("L6 callback rejects state signed with the client secret or the old hard-coded default", async () => {
  const { default: handler } = await import("./x-oauth-callback.js");
  setEnv({ cookie: COOKIE_SECRET });
  for (const bad of [signState(CLIENT_SECRET), signState("slid-phi-oauth-dev")]) {
    const m = mockRes();
    await handler({ method: "GET", headers: { host: "www.slidphilabs.com" }, query: { code: "c", state: bad }, url: "/api/x-oauth-callback" }, m.res);
    assert.equal(m.res.statusCode, 400);
    assert.ok(m.body().includes("Bad state"), "state signed without the cookie secret must fail verification");
  }
});

test("L6 callback accepts cookie-secret state (reaches the exchange, which then fails on the stub)", async () => {
  const { default: handler } = await import("./x-oauth-callback.js");
  setEnv({ cookie: COOKIE_SECRET });
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: false, status: 400, text: async () => JSON.stringify({ error: "invalid_grant" }) });
  try {
    const m = mockRes();
    await handler({ method: "GET", headers: { host: "www.slidphilabs.com" }, query: { code: "c", state: signState(COOKIE_SECRET) }, url: "/api/x-oauth-callback" }, m.res);
    assert.equal(m.res.statusCode, 400);
    assert.ok(m.body().includes("Token exchange failed"), "valid state must pass verification and reach the exchange");
    assert.ok(!m.body().includes("Bad state"));
  } finally { globalThis.fetch = realFetch; }
});
