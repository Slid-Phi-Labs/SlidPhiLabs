/** Sitemap + internal-link tests (LAB50 step 44, rebuilt for the truth site). Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 *
 * sitemap.xml is built from content/truth.json: every built page plus the
 * kept pages marked for the sitemap. It names no dead or retired page, and
 * same-site links on every page resolve to a file, a route, or a 301.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { loadTruth, sitemapPaths } from "../../scripts/build-site.mjs";

const site = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const BASE = "https://www.slidphilabs.com";
const truth = loadTruth();
const sm = readFileSync(join(site, "sitemap.xml"), "utf8");
const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const redirects = JSON.parse(readFileSync(join(site, "lib", "site-redirects.json"), "utf8"));
const serverSrc = readFileSync(join(site, "server.mjs"), "utf8");

function resolves(slug) {
  if (slug === "") return existsSync(join(site, "index.html"));
  return existsSync(join(site, slug + ".html"))
    || existsSync(join(site, slug, "index.html"))
    || existsSync(join(site, slug));
}

function htmlFiles() {
  const out = execFileSync("git", ["ls-files", "*.html"], { cwd: site, encoding: "utf8" }).split("\n").filter(Boolean);
  for (const p of truth.pages) if (!out.includes(p.file)) out.push(p.file);
  return out.filter((f) => existsSync(join(site, f)));
}

test("sitemap lists exactly the truth pages and kept public pages", () => {
  const want = sitemapPaths(truth).map((p) => BASE + (p === "/" ? "/" : p));
  assert.deepEqual(locs, want);
  assert.equal(new Set(locs).size, locs.length);
  for (const p of truth.pages) assert.ok(locs.includes(BASE + (p.path === "/" ? "/" : p.path)), p.path);
});

test("every sitemap URL resolves to a file and none is retired", () => {
  for (const u of locs) {
    const path = u.slice(BASE.length) || "/";
    const key = path.replace(/\/$/, "") || "/";
    assert.ok(!redirects[key], "retired path in sitemap: " + path);
    assert.ok(resolves(path.replace(/^\//, "").replace(/\/$/, "")), "dead sitemap entry: " + path);
  }
});

test("same-site links resolve", () => {
  const vercel = JSON.parse(readFileSync(join(site, "vercel.json"), "utf8"));
  const rewriteSrc = new Set((vercel.rewrites || []).map((r) => String(r.source || "").replace(/\/$/, "")));
  const broken = [];
  for (const f of htmlFiles()) {
    const html = readFileSync(join(site, f), "utf8");
    for (const m of html.matchAll(/href="(\/[^"#?]*)"/g)) {
      const path = m[1];
      if (path.startsWith("//")) continue;
      if (/^\/(api|mcp|v1)(\/|$)/.test(path)) continue; // live routes, not files
      if (/\.[a-z0-9]+$/i.test(path) && !/\.(html?|txt|json|xml|css|js|png|jpg|svg|webmanifest|md)$/i.test(path)) continue;
      const key = path.replace(/\/$/, "") || "/";
      if (redirects[key] || serverSrc.includes('"' + key + '"') || rewriteSrc.has(key)) continue; // a live 301 or route
      const slug = path.replace(/^\//, "").replace(/\/$/, "").replace(/\.html?$/, "");
      if (!resolves(slug)) broken.push(f + " -> " + path);
    }
  }
  assert.deepEqual(broken.slice(0, 30), [], broken.length + " broken internal links");
});
