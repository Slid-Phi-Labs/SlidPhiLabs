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

test("homepage leads with compression and telemetry, shows the proof and links the try path", () => {
  const site = join(dirname(fileURLToPath(import.meta.url)), "..");
  const home = readFileSync(join(site, "index.html"), "utf8");
  assert.match(home, /Smaller logs\. Every byte back\./);
  assert.match(home, /id="proof"/);
  assert.match(home, /id="pricing"/);
  assert.match(home, /id="cuni"/);
  assert.match(home, /18,956,663 bytes/);
  assert.doesNotMatch(home, /Agentic Ops/);
  for (const slug of ["telemetry", "pcc/mosaic", "box", "cuni", "projects", "pricing"]) {
    assert.ok(home.includes('href="/' + slug + '"'), slug);
  }
});

test("lab navigation and FAQ are present before JavaScript runs", () => {
  const site = join(dirname(fileURLToPath(import.meta.url)), "..");
  for (const route of ["index.html", "explore/cuni/index.html", "pquec/index.html", "pay.html", "wiki/index.html", "subs/psi/index.html"]) {
    const page = renderLabPage(readFileSync(join(site, route), "utf8"));
    const mast = page.match(/<header id="lab-mast">([\s\S]*?)<\/header>/)[1];
    const labels = [...mast.matchAll(/<a class="lab-destination" [^>]*>([^<]+)<\/a>/g)].map(match => match[1]);
    assert.deepEqual(labels, ["PCC: Mosaic", "Telemetry", "CuNi", "Pricing", "Slid-llm/FAQ chatbox"]);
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

test("every public page renders in the same shell: one header, shared theme and footer", async () => {
  const { readdirSync, statSync } = await import("node:fs");
  const site = join(dirname(fileURLToPath(import.meta.url)), "..");
  const skipDirs = new Set(["node_modules", "assets", "api", "test", "scripts", "lib", "subs", "arn-workspace", "x-oauth"]);
  const files = [];
  (function walk(dir) {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) { if (!skipDirs.has(name) && !name.startsWith(".")) walk(full); }
      else if (name.endsWith(".html")) files.push(full);
    }
  })(site);
  const problems = [];
  for (const file of files) {
    const raw = readFileSync(file, "utf8");
    if (/<meta\b[^>]*http-equiv=["']refresh/i.test(raw) || !/<body\b/i.test(raw)) continue;
    const page = renderLabPage(raw);
    const rel = file.slice(site.length + 1);
    if ((page.match(/<header id="lab-mast">/g) || []).length !== 1) problems.push(rel + ": header count");
    if (!page.includes("/assets/site-shell.css")) problems.push(rel + ": no shared theme");
    if (!/\/assets\/chrome\.js/.test(page)) problems.push(rel + ": no shared footer script");
    if (!/<main\b/i.test(page)) problems.push(rel + ": no main content panel");
    if (/<header\b[^>]*class="(?:site-nav|pf-top|site-header)"/i.test(page)) problems.push(rel + ": old page header");
    if (/\/assets\/(?:site-header|brand-header)\.css/.test(page)) problems.push(rel + ": old header styles");
  }
  assert.deepEqual(problems, []);
});

test("shared header and footer leave out products that are no longer in focus", () => {
  const site = join(dirname(fileURLToPath(import.meta.url)), "..");
  const page = renderLabPage(readFileSync(join(site, "pcc.html"), "utf8"));
  const mast = page.match(/<header id="lab-mast">([\s\S]*?)<\/header>/)[1];
  const chrome = readFileSync(join(site, "assets", "chrome.js"), "utf8");
  const footer = chrome.slice(chrome.indexOf("function footer()"), chrome.indexOf("function inject()"));
  for (const block of [mast, footer]) {
    assert.doesNotMatch(block, /href="\/(?:x402|tollkeeper|warrant|rider|awlpay|hq|lab-pass)"/);
    assert.doesNotMatch(block, /spl-arn\.fly\.dev/);
  }
  assert.match(footer, /href="\/projects"/);
  assert.ok(existsSync(join(site, "projects.html")));
  assert.ok(existsSync(join(site, "telemetry.html")));
});
