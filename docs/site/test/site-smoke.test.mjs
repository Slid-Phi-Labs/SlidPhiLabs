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
  for (const slug of ["atlas", "nature-27", "loops"]) {
    assert.equal(existsSync(join(site, slug, "index.html")), true, slug);
    assert.match(server, new RegExp(`"/${slug}": "/${slug}/index.html"`));
    assert.match(sitemap, new RegExp(`https://www\\.slidphilabs\\.com/${slug}</loc>`));
  }
  const benchmark = JSON.parse(readFileSync(join(site, "nature-27", "benchmark.json"), "utf8"));
  assert.equal(benchmark.length, 12);
  assert.equal(benchmark[0].name, "diamond_hub_c");
});

test("homepage puts proof before payment and links the new destinations", () => {
  const site = join(dirname(fileURLToPath(import.meta.url)), "..");
  const home = readFileSync(join(site, "index.html"), "utf8");
  const proof = home.indexOf('href="#start">Try a free proof</a>');
  const start = home.indexOf('id="start"');
  const prices = home.indexOf('class="spl-prices"');
  assert.ok(proof >= 0 && start > proof && prices > start);
  for (const slug of ["atlas", "nature-27", "loops"]) {
    assert.match(home, new RegExp(`href="/${slug}/"`));
  }
});
