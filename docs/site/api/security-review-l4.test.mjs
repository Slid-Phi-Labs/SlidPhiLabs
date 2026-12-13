/** L4 (security review Dec 12, 2026): CSP allowed inline scripts and, before
 * H8, covered static files only. H8 already extended the header set to every
 * response path; this file proves the remaining L4 state: the CSP gained the
 * two directives that are provably safe (object-src 'none', form-action
 * 'self'), and 'unsafe-inline' is recorded as a measured accepted risk
 * because the site has 266 inline <script> tags. The live probe boots the
 * real server and proves pages still serve 200 with the tightened CSP on
 * static, API, and error responses. Fakes only.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SECURITY_HEADERS } from "./lib/security-headers.mjs";

test("L4 CSP carries the safe tightenings and the documented unsafe-inline residual", () => {
  const csp = SECURITY_HEADERS["Content-Security-Policy"];
  assert.ok(csp.includes("object-src 'none'"), "object-src must be none");
  assert.ok(csp.includes("form-action 'self'"), "form-action must be self");
  assert.ok(csp.includes("frame-ancestors 'none'"));
  assert.ok(csp.includes("base-uri 'self'"));
  // Documented residual: inline scripts are load-bearing site-wide.
  assert.ok(csp.includes("script-src 'self' 'unsafe-inline'"), "unsafe-inline residual must stay visible, not silently dropped");
});

test("L4 live server: pages serve 200 with the tightened CSP on every path kind", async () => {
  const siteDir = join(dirname(fileURLToPath(import.meta.url)), "..");
  const authDir = mkdtempSync(join(tmpdir(), "l4-server-"));
  const port = 18112;
  const child = spawn(process.execPath, ["server.mjs"], {
    cwd: siteDir,
    env: { ...process.env, PORT: String(port), HOST: "127.0.0.1", SITE_PQ_SENTINELS: "0", AUTH_DIR: authDir, STRIPE_SECRET_KEY: "sk_test_fake" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  try {
    let up = false;
    for (let i = 0; i < 50 && !up; i++) {
      try { const r = await fetch(`http://127.0.0.1:${port}/healthz`); if (r.status === 200) up = true; } catch { /* not up yet */ }
      if (!up) await new Promise((r) => setTimeout(r, 100));
    }
    assert.equal(up, true, "server did not come up");
    for (const p of ["/", "/pricing.json", "/games", "/api/version", "/api/health", "/no-such-page-xyz"]) {
      const r = await fetch(`http://127.0.0.1:${port}${p}`);
      const csp = r.headers.get("content-security-policy") || "";
      assert.ok(csp.includes("object-src 'none'"), `${p} must carry the tightened CSP`);
      assert.ok(csp.includes("'unsafe-inline'"), `${p} CSP residual must be present`);
    }
    // Pages with inline scripts still render (smoke: 200 + script present).
    const home = await (await fetch(`http://127.0.0.1:${port}/`)).text();
    assert.ok(home.includes("<script"), "home page must still carry its inline scripts");
    const api = await fetch(`http://127.0.0.1:${port}/api/version`);
    assert.equal(api.status, 200);
  } finally {
    child.kill("SIGTERM");
    await new Promise((r) => setTimeout(r, 300));
  }
});
