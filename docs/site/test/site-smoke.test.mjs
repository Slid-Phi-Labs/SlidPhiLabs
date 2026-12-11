import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { aliasTool, siteRewrite } from "../api/lib/call-doors.mjs";

test("v1 warrant paths rewrite to api handlers", () => {
  assert.equal(siteRewrite("/v1/warrant/revoke"), "/api/warrant/revoke");
  assert.equal(siteRewrite("/v1/warrant/release"), "/api/warrant/release");
});

test("unknown paths and tools are refused without network", () => {
  assert.equal(siteRewrite("/nope-xyz"), null);
  assert.equal(aliasTool("compress"), "spl_compress");
  assert.equal(aliasTool("bogus-tool"), null);
});

test("new flagship destinations are routed and discoverable", () => {
  const site = join(dirname(fileURLToPath(import.meta.url)), "..");
  const server = readFileSync(join(site, "server.mjs"), "utf8");
  const sitemap = readFileSync(join(site, "sitemap.xml"), "utf8");
  for (const slug of ["atlas", "loops"]) {
    assert.equal(existsSync(join(site, slug, "index.html")), true, slug);
    assert.match(server, new RegExp(`"/${slug}": "/${slug}/index.html"`));
    assert.match(sitemap, new RegExp(`https://www\\.slidphilabs\\.com/${slug}</loc>`));
  }
});

test("homepage uses the night-lab format and links the flagship pages", () => {
  const site = join(dirname(fileURLToPath(import.meta.url)), "..");
  const home = readFileSync(join(site, "index.html"), "utf8");
  assert.match(home, /<h1>Control the agents\. Keep people safe\.<\/h1>/);
  assert.match(home, /class="home-night"/);
  assert.match(home, /chrome\.js\?v=60/);
  const doors = home.indexOf('href="#agentic-title"');
  const claim = home.indexOf('href="/claim"');
  assert.ok(doors >= 0 && claim > doors);
  for (const slug of ["atlas", "loops"]) {
    assert.match(home, new RegExp(`href="/${slug}/"`));
  }
});
