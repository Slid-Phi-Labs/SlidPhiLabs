/** H8 (security review Dec 12, 2026): reflected XSS in x-oauth-callback
 * + security headers on every response. Fakes only; the live-server
 * probe runs the real server.mjs on localhost with fake env. */
import assert from "node:assert/strict";
import { test } from "node:test";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { escapeHtml, SECURITY_HEADERS, applySecurityHeaders } from "./lib/security-headers.mjs";
import handler from "./x-oauth-callback.js";

process.env.X_CLIENT_ID = "h8-fake-client-id";
process.env.X_CLIENT_SECRET = "h8-fake-client-secret";
process.env.X_OAUTH_COOKIE_SECRET = "h8-fake-cookie-secret";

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
    headers,
    body: () => body,
  };
}
const call = async (query, headers = {}) => {
  const m = mockRes();
  const qs = new URLSearchParams(query).toString();
  await handler(
    { method: "GET", headers, query, url: `/api/x-oauth-callback?${qs}` },
    m.res
  );
  return { status: m.res.statusCode, headers: m.headers, body: m.body() };
};

test("H8: escapeHtml neutralizes markup, quotes, and ampersands", () => {
  assert.equal(escapeHtml('<script>alert("x")</script>'), "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;");
  assert.equal(escapeHtml("a'b&c"), "a&#39;b&amp;c");
  assert.equal(escapeHtml(null), "");
  assert.equal(escapeHtml(42), "42");
});

test("H8: error query values are escaped, never reflected raw", async () => {
  const payload = '<script>alert(1)</script>';
  const r = await call({ error: payload, error_description: '"><img src=x onerror=alert(2)>' });
  assert.equal(r.status, 400);
  assert.ok(!r.body.includes(payload), "raw script must not appear");
  assert.ok(!r.body.includes("<img src=x"), "raw img must not appear");
  assert.ok(r.body.includes("&lt;script&gt;alert(1)&lt;/script&gt;"));
  assert.ok(r.body.includes("&lt;img src=x"));
});

test("H8: Host-header-derived redirect URI is escaped", async () => {
  const r = await call(
    { error: "access_denied" },
    { "x-forwarded-host": 'evil"><svg onload=alert(1)>', "x-forwarded-proto": "https" }
  );
  assert.equal(r.status, 400);
  assert.ok(!r.body.includes("<svg onload"), "raw svg must not appear");
  assert.ok(r.body.includes("&lt;svg onload=alert(1)&gt;"));
});

function signedState(secret) {
  const payload = { v: "pkce-verifier-h8", exp: Date.now() + 600000 };
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(data).digest("base64url");
  return `${data}.${sig}`;
}

test("H8: upstream token-exchange error text is escaped", async () => {
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => ({
    ok: false, status: 400,
    text: async () => JSON.stringify({ error_description: "<script>alert(3)</script>" }),
  });
  try {
    const r = await call({ code: "one-shot-code", state: signedState(process.env.X_OAUTH_COOKIE_SECRET) });
    assert.equal(r.status, 400);
    assert.ok(!r.body.includes("<script>alert(3)"));
    assert.ok(r.body.includes("&lt;script&gt;alert(3)&lt;/script&gt;"));
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("H8: callback responses carry CSP and the other security headers", async () => {
  const r = await call({ error: "access_denied", error_description: "nope" });
  assert.equal(r.headers["content-security-policy"], SECURITY_HEADERS["Content-Security-Policy"]);
  assert.equal(r.headers["strict-transport-security"], SECURITY_HEADERS["Strict-Transport-Security"]);
  assert.equal(r.headers["x-content-type-options"], "nosniff");
  assert.equal(r.headers["x-frame-options"], "DENY");
  assert.equal(r.headers["referrer-policy"], SECURITY_HEADERS["Referrer-Policy"]);
});

test("H8: applySecurityHeaders does not overwrite a handler-set header", () => {
  const headers = {};
  const res = {
    setHeader(k, v) { headers[k] = v; },
    getHeader(k) { return headers[k]; },
  };
  res.setHeader("Content-Security-Policy", "custom");
  applySecurityHeaders(res);
  assert.equal(headers["Content-Security-Policy"], "custom");
  assert.equal(headers["X-Frame-Options"], "DENY");
});

test("H8: live server — API and health responses carry security headers", async () => {
  const siteDir = join(dirname(fileURLToPath(import.meta.url)), "..");
  const authDir = mkdtempSync(join(tmpdir(), "h8-server-"));
  const port = 18107;
  const child = spawn(process.execPath, ["server.mjs"], {
    cwd: siteDir,
    env: {
      ...process.env,
      PORT: String(port),
      HOST: "127.0.0.1",
      SITE_PQ_SENTINELS: "0",
      AUTH_DIR: authDir,
      STRIPE_SECRET_KEY: "sk_test_fake",
    },
    stdio: "ignore",
  });
  try {
    let up = false;
    for (let i = 0; i < 50 && !up; i++) {
      try {
        const r = await fetch(`http://127.0.0.1:${port}/healthz`);
        if (r.status === 200) up = true;
      } catch { /* not up yet */ }
      if (!up) await new Promise((r) => setTimeout(r, 100));
    }
    assert.equal(up, true, "server did not come up");
    for (const p of ["/api/version", "/healthz", "/api/health"]) {
      const r = await fetch(`http://127.0.0.1:${port}${p}`);
      assert.equal(r.headers.get("content-security-policy"), SECURITY_HEADERS["Content-Security-Policy"], p);
      assert.equal(r.headers.get("x-content-type-options"), "nosniff", p);
      assert.equal(r.headers.get("strict-transport-security"), SECURITY_HEADERS["Strict-Transport-Security"], p);
    }
    // A 404 API path also carries the headers.
    const nf = await fetch(`http://127.0.0.1:${port}/api/no-such-route-h8`);
    assert.equal(nf.status, 404);
    assert.equal(nf.headers.get("content-security-policy"), SECURITY_HEADERS["Content-Security-Policy"]);
  } finally {
    child.kill("SIGTERM");
  }
});
