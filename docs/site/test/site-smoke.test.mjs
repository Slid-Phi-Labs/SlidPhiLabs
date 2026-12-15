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

test("homepage introduces ArN, includes the sample receipt and links the catalog", () => {
  const site = join(dirname(fileURLToPath(import.meta.url)), "..");
  const home = readFileSync(join(site, "index.html"), "utf8");
  assert.match(home, /We are <span>Agentic Ops<\/span>/);
  assert.match(home, /<details class="receipt"(?:\s[^>]*)?>/);
  assert.match(home, /id="pricing"/);
  for (const slug of ["atlas", "loops", "explore/arn", "explore/cuni", "explore/slid-llm"]) {
    assert.ok(home.includes('href="/' + slug + '/"'), slug);
    assert.ok(existsSync(join(site, slug, "index.html")), slug);
  }
});

test("lab navigation and FAQ are present before JavaScript runs", () => {
  const site = join(dirname(fileURLToPath(import.meta.url)), "..");
  for (const route of ["index.html", "explore/cuni/index.html", "pquec/index.html", "pay.html", "wiki/index.html", "subs/psi/index.html"]) {
    const page = renderLabPage(readFileSync(join(site, route), "utf8"));
    const mast = page.match(/<header id="lab-mast">([\s\S]*?)<\/header>/)[1];
    const labels = [...mast.matchAll(/<a class="lab-destination" [^>]*>([^<]+)<\/a>/g)].map(match => match[1]);
    assert.deepEqual(labels, ["PqueC", "PCC: Mosaic", "Agent Rider Network", "PSi", "Slid-llm/FAQ chatbox"]);
    assert.match(page, /<dialog id="lab-faq"/);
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
  assert.match(page, /chrome\.js/);
  assert.match(page, /"@type":"FAQPage"/);
  assert.doesNotMatch(page, /silesia|x402|tollkeeper|scout|sniper|43\.72/i);
  assert.ok(read("pcc.html").includes('href="/pcc/mosaic"'));
  const base = "https://www.slidphilabs.com";
  const paths = [...read("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((m) => new URL(m[1].trim()))
    .filter((u) => u.origin === base)
    .map((u) => u.pathname);
  assert.ok(paths.includes("/pcc/mosaic"));
  assert.ok(!paths.includes("/pcc-mosaic") && !paths.includes("/pcc-mosaic.html"));
  const llmsPaths = (read("llms.txt").match(/https?:\/\/[^\s<>()"'|`]+/g) || [])
    .map((raw) => { try { return new URL(raw.replace(/[.,;:]+$/, "")); } catch { return null; } })
    .filter((u) => u && u.origin === base)
    .map((u) => u.pathname);
  assert.ok(llmsPaths.includes("/pcc/mosaic"));
});
