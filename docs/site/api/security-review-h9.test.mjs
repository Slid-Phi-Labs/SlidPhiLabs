/** H9 (security review Dec 12, 2026): dynamic route import must not load
 * test files (or lib helpers / traversal paths). Proven by a live-server
 * probe: before the fix, requesting /api/*.test executed the tests
 * inside the server process. Fakes only; localhost probe with fake env. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { isAllowedApiRoute } from "./lib/api-route-allowlist.mjs";

test("H9: allowlist admits real routes only", () => {
  for (const ok of [
    "ops", "rider", "money", "access-verify", "warrant/issue", "warrant/receipt",
    "rider/claim", "phi/metrics", "x402-suite", "stripe-webhook", "health",
  ]) {
    assert.equal(isAllowedApiRoute(ok), true, ok);
  }
  for (const no of [
    "", "ops.test", "x402-suite.test", "rider.test", "rider/claim.test",
    "benchx.test", "security-review-c1.test",
    "lib/usage-meter", "lib/spl-box-gate", "lib/pq-sentinels-gate",
    "../server", "..", ".", "ops/../server", "ops//money",
    "ops\\money", ".hidden", "api/.env", "warrant/../ops",
    "ops.test.js", "lib",
  ]) {
    assert.equal(isAllowedApiRoute(no), false, no);
  }
  assert.equal(isAllowedApiRoute(null), false);
  assert.equal(isAllowedApiRoute(42), false);
});

test("H9: live server never executes test files, real routes still work", async () => {
  const siteDir = join(dirname(fileURLToPath(import.meta.url)), "..");
  const authDir = mkdtempSync(join(tmpdir(), "h9-server-"));
  const port = 18109;
  let stdout = "";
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
    stdio: ["ignore", "pipe", "pipe"],
  });
  child.stdout.on("data", (d) => { stdout += String(d); });
  child.stderr.on("data", (d) => { stdout += String(d); });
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
    // Real route still loads and answers.
    const v = await fetch(`http://127.0.0.1:${port}/api/version`);
    assert.equal(v.status, 200);
    // Test / lib / traversal paths: 404, and — the point of H9 — no
    // test code executes inside the server process.
    for (const p of [
      "/api/ops.test", "/api/x402-suite.test", "/api/rider.test",
      "/api/rider/claim.test", "/api/benchx.test",
      "/api/lib/usage-meter", "/api/lib/spl-box-gate",
      "/api/security-review-c1.test",
    ]) {
      const r = await fetch(`http://127.0.0.1:${port}${p}`);
      assert.equal(r.status, 404, p);
    }
    await new Promise((r) => setTimeout(r, 700));
    assert.ok(!stdout.includes("✔"), `server log must not contain test results:\n${stdout.slice(0, 2000)}`);
    assert.ok(!stdout.includes("✖"), "server log must not contain test failures");
    assert.ok(!stdout.includes("C1:"), "server log must not contain test names");
  } finally {
    child.kill("SIGTERM");
  }
});
