import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { renderLabPage } from "../lib/lab-header.mjs";
import { aliasTool, siteRewrite } from "../api/lib/call-doors.mjs";

test("v1 warrant paths rewrite to api handlers", () => {
  assert.equal(siteRewrite("/v1/warrant/revoke"), "/api/warrant/revoke");
  assert.equal(siteRewrite("/v1/warrant/release"), "/api/warrant/release");
});

test("unknown paths and tools are refused without network", () => {
  assert.equal(siteRewrite("/nope-xyz"), null);
  assert.equal(aliasTool("compress"), null);
  assert.equal(aliasTool("bogus-tool"), null);
});

test("the truth-built pages are routed and in the sitemap", () => {
  const site = join(dirname(fileURLToPath(import.meta.url)), "..");
  const sitemap = readFileSync(join(site, "sitemap.xml"), "utf8");
  for (const [path, file] of [["/telemetry", "telemetry.html"], ["/store", "store.html"], ["/inference", "inference.html"], ["/cuni", "cuni.html"], ["/pricing", "pricing.html"]]) {
    assert.equal(existsSync(join(site, file)), true, file);
    assert.match(sitemap, new RegExp("https://www\\.slidphilabs\\.com" + path + "</loc>"));
  }
});

test("homepage has a central research door and the two preserved division doors", () => {
  const site = join(dirname(fileURLToPath(import.meta.url)), "..");
  const home = readFileSync(join(site, "index.html"), "utf8");
  assert.match(home, /<meta name="spl-build" content="truth">/);
  assert.match(home, /<h1 id="engine-heading" class="destination engine-label">/);
  assert.match(home, /C\.U\.B\.E\. OmNi × CR3aT0r/);
  assert.ok(home.indexOf('<nav class="doors"') < home.indexOf('id="engine-heading"'));
  assert.match(home, /class="portal portal-engine" href="\/math-research"/);
  for (const src of ["/assets/brand/sp-logo-240.png", "/assets/brand/cube-omni.png", "/assets/brand/creator-mark.png"]) assert.ok(home.includes('src="' + src + '"'), src);
  assert.match(home, /PCC Data Division/);
  assert.match(home, /Agentic Ops/);
  for (const href of ["/math-research", "/pcc-data", "/agentic-ops", "/cuni", "/store", "/pricing", "/box"]) assert.ok(home.includes('href="' + href + '"'), href);
});

test("site navigation and the guide are present before JavaScript runs", () => {
  const site = join(dirname(fileURLToPath(import.meta.url)), "..");
  for (const route of ["pricing.html", "pquec/index.html", "pay.html", "explore/arn/index.html", "subs/psi/index.html"]) {
    const page = renderLabPage(readFileSync(join(site, route), "utf8"));
    const nav = page.match(/<nav class="sp-nav" id="sp-nav"[^>]*>([\s\S]*?)<\/nav>/);
    assert.ok(nav, route + " has the site nav");
    const labels = [...nav[1].matchAll(/<a [^>]*>([^<]+)<\/a>/g)].map((m) => m[1]);
    assert.deepEqual(labels.slice(0, 7), ["Mosaic", "Telemetry", "Inference", "CuNi", "Store", "Pricing", "About"], route);
    assert.match(page, /<dialog class="sp-dialog" id="sp-guide"/, route);
    assert.equal((page.match(/id="sp-header"/g) || []).length, 1, route + " has one header");
  }
});

test("PCC: Mosaic page is routed, redirected, linked and discoverable", () => {
  const site = join(dirname(fileURLToPath(import.meta.url)), "..");
  const read = (f) => readFileSync(join(site, f), "utf8");
  const server = read("server.mjs");
  assert.ok(existsSync(join(site, "pcc", "mosaic", "index.html")));
  assert.ok(!existsSync(join(site, "pcc-mosaic.html")));
  assert.ok(!server.includes("pcc-mosaic"));
  assert.match(server, /"\/mosaic": "\/pcc\/mosaic"/);
  const page = read("pcc/mosaic/index.html");
  assert.match(page, /<link rel="canonical" href="https:\/\/www\.slidphilabs\.com\/pcc\/mosaic"\/>/);
  assert.match(page, /"@type":"FAQPage"/);
  assert.doesNotMatch(page, /silesia|x402|tollkeeper|scout|sniper|43\.72/i);
  assert.ok(read("index.html").includes('href="/pcc/mosaic"'));
  const redirects = JSON.parse(read("lib/site-redirects.json"));
  assert.equal(redirects["/pcc"], "/pcc/mosaic");
  const base = "https://www.slidphilabs.com";
  const paths = [...read("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((m) => new URL(m[1].trim()))
    .filter((u) => u.origin === base)
    .map((u) => u.pathname);
  assert.ok(paths.includes("/pcc/mosaic"));
  assert.ok(!paths.includes("/pcc-mosaic") && !paths.includes("/pcc-mosaic.html"));
  const llmsPaths = (read("llms.txt").match(/https?:\/\/[^\s<>()"'|]+/g) || [])
    .map((raw) => { try { return new URL(raw.replace(/[.,;:]+$/, "")); } catch { return null; } })
    .filter((u) => u && u.origin === base)
    .map((u) => u.pathname);
  assert.ok(llmsPaths.includes("/pcc/mosaic"));
});
