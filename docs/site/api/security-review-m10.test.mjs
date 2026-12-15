/** M10 tests (security review Dec 12, 2026): allowlist-based static
 * serving. Before the fix the server served anything under the site
 * root except a short deny-list (lib/scripts/tests/package.json, and
 * data/auth-secret.txt + data/lab-users.json on a local fly deploy).
 * Proven by a predicate table plus a live-server probe (H9 pattern,
 * port 18110, fake env, localhost only). The probe creates temporary
 * data/lab-users.json + data/auth-secret.txt inside the site dir and
 * removes them in `finally`, so nothing leaks into the tree. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkPublicStaticPath } from "./lib/static-allowlist.mjs";

test("M10: predicate admits public content and denies source/secrets", () => {
  for (const ok of [
    "index.html", "pricing.json", "assets/site.js", "assets/style.css",
    "deck/slid-phi-labs-pitch-deck.pptx", "zeros10k.bin",
    "suite-folder/samples/zeros_1k.i32le", "slidphilabs_public_proof.py",
    ".well-known/mcp/server-card.json", ".well-known/mcp-registry-auth",
    ".well-known/security.txt", "NOTICE", "docs/guide.md", "humans/index.html",
    "mcp/.well-known/glama.json",
  ]) {
    assert.equal(checkPublicStaticPath(ok).ok, true, ok);
  }
  for (const no of [
    "package.json", "package-lock.json", "server.mjs", "Dockerfile", "fly.toml",
    "scripts/check-navigation.mjs", "test/site-smoke.test.mjs",
    "lib/lab-header.mjs", "api/lib/rate-limit.mjs", "bin/tool.sh",
    "data/lab-users.json", "data/auth-secret.txt", "data/duos-latest.json",
    "node_modules/foo/index.js", ".git/config", "voice-agent/agent.mjs",
    ".vercel/output/index.html", "sub/.env", ".env", "sub/x.secret",
    "sub/key.pem", "sub/id.key", "a/b/package.json", "lab/CADENCE_MIRROR_CANCEL.md",
    "../server.mjs", "a/../b.html", "a//b.html", ".hidden/file.txt",
    "file.exe", "file.sh", "file.wasm", "", "mcp-server.json.bak",
    "mcp/.git/config", "mcp/.well-known/.env", "foo/.well-known/glama.json",
    "mcp/x/.well-known/glama.json",
  ]) {
    assert.equal(checkPublicStaticPath(no).ok, false, no);
  }
  // Rewrite targets under /lab are intentional publications — but the
  // basename deny still wins even through a rewrite.
  assert.equal(checkPublicStaticPath("lab/DIVINE_CODEX.json", { viaRewrite: true }).ok, true);
  assert.equal(checkPublicStaticPath("lab/CODEX_RELEASE.md", { viaRewrite: true }).ok, true);
  assert.equal(checkPublicStaticPath("lab/auth-secret.txt", { viaRewrite: true }).ok, false);
  assert.equal(checkPublicStaticPath("lab/package.json", { viaRewrite: true }).ok, false);
  // A rewrite does not open other denied segments.
  assert.equal(checkPublicStaticPath("scripts/x.mjs", { viaRewrite: true }).ok, false);
  assert.equal(checkPublicStaticPath("data/lab-users.json", { viaRewrite: true }).ok, false);
});

test("M10: live server 404s source/secret paths, serves public + rewrite targets", async () => {
  const siteDir = join(dirname(fileURLToPath(import.meta.url)), "..");
  const authDir = mkdtempSync(join(tmpdir(), "m10-server-"));
  // Simulate a local fly deploy: secrets present on the machine.
  const dataDir = join(siteDir, "data");
  const planted = [join(dataDir, "lab-users.json"), join(dataDir, "auth-secret.txt")];
  for (const f of planted) writeFileSync(f, "SECRET-PLANTED-BY-M10-TEST");
  const port = 18110;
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
    for (const p of [
      "/package.json", "/package-lock.json", "/server.mjs", "/Dockerfile", "/fly.toml",
      "/scripts/check-navigation.mjs", "/test/site-smoke.test.mjs",
      "/lib/lab-header.mjs", "/api/lib/rate-limit.mjs",
      "/data/lab-users.json", "/data/auth-secret.txt", "/data/duos-latest.json",
      "/.git/config", "/.env", "/lab/CADENCE_MIRROR_CANCEL.md",
    ]) {
      const r = await fetch(`http://127.0.0.1:${port}${p}`);
      assert.equal(r.status, 404, p);
      const text = await r.text();
      assert.ok(!text.includes("SECRET-PLANTED-BY-M10-TEST"), `secret leaked via ${p}`);
    }
    // Public content still serves.
    for (const [p, want] of [
      ["/", 200], ["/pricing.json", 200], ["/.well-known/mcp/server-card.json", 200],
      ["/codex.json", 200], ["/NOTICE", 200], ["/zeros10k.bin", 200],
      ["/mcp/.well-known/glama.json", 200], ["/.well-known/glama.json", 200],
    ]) {
      const r = await fetch(`http://127.0.0.1:${port}${p}`);
      assert.equal(r.status, want, p);
    }
  } finally {
    child.kill("SIGTERM");
    await new Promise((r) => setTimeout(r, 300));
    for (const f of planted) rmSync(f, { force: true });
  }
});
