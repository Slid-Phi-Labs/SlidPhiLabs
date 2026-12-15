#!/usr/bin/env node
/**
 * Proves the public site against content/truth.json.
 *
 *   node docs/site/scripts/check-truth.mjs            # offline checks (CI)
 *   node docs/site/scripts/check-truth.mjs --online   # also fetch every public proof URL
 *
 * Fails when:
 *  (a) a built page shows a word, figure or claim that is not in truth.json,
 *      or a copy string in truth.json carries a raw number (numbers must come
 *      from a fact with proof);
 *  (b) a fact or project has no proof, or an offline-checkable proof is wrong
 *      (missing repo file, wrong value at a JSON pointer, bad derivation);
 *  (c) a banned figure or phrase appears on a page or in llms.txt, agents.txt,
 *      ai.txt, humans.txt, robots.txt or sitemap.xml;
 *  plus: built files are stale, payment wording without the locked line,
 *  Rider wording on pages that must not lead with it, broken internal links,
 *  redirects or sitemap entries that point nowhere.
 */
import { readFileSync, existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { SITE, loadTruth, buildAll, plain, BUILD_MARK, sitemapPaths } from "./build-site.mjs";

const REPO = join(SITE, "..", "..");
const PROOF_TYPES = new Set(["url", "repo-file", "repo-json", "derived", "command"]);
const COPY_SKIP_KEYS = new Set(["href", "path", "file", "id", "nav", "type", "style", "featured"]);
const NUM = /\d+(?:[.,]\d+)*/g;

const norm = (s) => String(s).replace(/\s+/g, " ").trim();
function decode(s) {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
}

function pointer(obj, ptr) {
  if (ptr === "" || ptr === "/") return obj;
  return ptr.split("/").slice(1).reduce((o, k) => (o == null ? undefined : o[k.replace(/~1/g, "/").replace(/~0/g, "~")]), obj);
}

function checkProof(t, owner, p, problems) {
  if (!p || !PROOF_TYPES.has(p.type)) { problems.push(owner + ": proof has unknown type " + JSON.stringify(p && p.type)); return; }
  if (p.type === "url") {
    if (!/^https:\/\/[^\s]+$/.test(p.url || "")) problems.push(owner + ": url proof needs an https url");
    if (!p.contains) problems.push(owner + ": url proof needs the text it should contain");
  } else if (p.type === "repo-file" || p.type === "repo-json") {
    const file = join(REPO, p.path || "");
    if (!p.path || !existsSync(file) || !statSync(file).isFile()) { problems.push(owner + ": repo proof file missing: " + p.path); return; }
    const body = readFileSync(file, "utf8");
    if (p.type === "repo-file" && p.contains && !body.includes(p.contains)) problems.push(owner + ": " + p.path + " does not contain " + JSON.stringify(p.contains));
    if (p.type === "repo-json") {
      let v;
      try { v = pointer(JSON.parse(body), p.pointer || ""); } catch (e) { problems.push(owner + ": " + p.path + " is not JSON"); return; }
      if (JSON.stringify(v) !== JSON.stringify(p.equals)) problems.push(owner + ": " + p.path + p.pointer + " is " + JSON.stringify(v) + ", truth says " + JSON.stringify(p.equals));
    }
  } else if (p.type === "derived") {
    const src = t.facts[p.from];
    if (!src) { problems.push(owner + ": derived from unknown fact " + p.from); return; }
    if (p.rule === "megabytes") {
      const bytes = Number(String(src.value).replace(/[^0-9]/g, ""));
      const want = (bytes / 1e6).toFixed(1) + " MB";
      const have = owner.startsWith("fact ") ? t.facts[owner.slice(5)].value : null;
      if (have !== want) problems.push(owner + ": should be " + want + " (from " + p.from + ")");
    } else problems.push(owner + ": unknown derivation rule " + p.rule);
  } else if (p.type === "command") {
    if (!p.run || !p.expect) problems.push(owner + ": command proof needs run and expect");
  }
}

function copyStrings(node, path, out) {
  if (typeof node === "string") out.push([path, node]);
  else if (Array.isArray(node)) node.forEach((x, i) => copyStrings(x, path + "[" + i + "]", out));
  else if (node && typeof node === "object") for (const [k, v] of Object.entries(node)) if (!COPY_SKIP_KEYS.has(k)) copyStrings(v, path + "." + k, out);
  return out;
}

function allStrings(node, out = []) {
  if (typeof node === "string") out.push(node);
  else if (typeof node === "number" || typeof node === "boolean") out.push(String(node));
  else if (Array.isArray(node)) node.forEach((x) => allStrings(x, out));
  else if (node && typeof node === "object") for (const v of Object.values(node)) allStrings(v, out);
  return out;
}

export function pageText(html) {
  const body = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ").replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ");
  const nodes = body.split(/<[^>]+>/).map((s) => norm(decode(s))).filter(Boolean);
  const attrs = [];
  for (const m of html.matchAll(/\s(?:title|alt|aria-label)="([^"]*)"/g)) if (m[1].trim()) attrs.push(norm(decode(m[1])));
  for (const m of html.matchAll(/<meta\s+(?:name|property)="(?:description|og:title|og:description)"\s+content="([^"]*)"/g)) attrs.push(norm(decode(m[1])));
  for (const m of html.matchAll(/<script type="application\/json" id="sp-try-copy">([\s\S]*?)<\/script>/g)) {
    try { for (const v of Object.values(JSON.parse(m[1]))) attrs.push(norm(v)); } catch { attrs.push("<<bad try copy json>>"); }
  }
  return { nodes, attrs, all: nodes.concat(attrs) };
}

function resolvesLocal(t, path, kept, generated) {
  const p = path.split("?")[0].split("#")[0];
  if (/^\/(api|mcp|v1)(\/|$)/.test(p)) return true;
  if (generated.has(p) || generated.has(p.replace(/\/$/, "")) || generated.has(p + "/")) return true;
  const rel = p.replace(/^\//, "");
  for (const cand of [rel, rel + ".html", rel.replace(/\/$/, "") + "/index.html"]) {
    if (cand && existsSync(join(SITE, cand)) && statSync(join(SITE, cand)).isFile()) {
      if (cand.endsWith(".html") && !kept.has(cand) && ![...generated.values()].length) return false;
      return true;
    }
  }
  if (p === "/gitdepot") return existsSync(join(SITE, "subs/gitdepot/index.html"));
  return false;
}

export function checkTruth({ truth = loadTruth(), files = null } = {}) {
  const t = truth;
  const problems = [];
  // (b) proofs
  for (const [id, f] of Object.entries(t.facts || {})) {
    if (typeof f.value !== "string" || !f.value) problems.push("fact " + id + ": needs a string value");
    if (!Array.isArray(f.proof) || !f.proof.length) { problems.push("fact " + id + ": has no proof"); continue; }
    for (const p of f.proof) checkProof(t, "fact " + id, p, problems);
  }
  for (const p of t.projects || []) {
    if (!p.name || !p.line) problems.push("project " + p.id + ": needs a name and a line");
    if (!Array.isArray(p.proof) || !p.proof.length) { problems.push("project " + p.id + ": has no proof"); continue; }
    for (const pr of p.proof) checkProof(t, "project " + p.id, pr, problems);
  }
  // (a) copy carries no raw numbers; every placeholder is a fact
  for (const [path, s] of copyStrings({ ui: t.ui, pages: t.pages, offers: (t.offers || []).map((o) => ({ name: o.name, description: o.description })) }, "", [])) {
    for (const m of s.matchAll(/\{\{([^}]+)\}\}/g)) if (!t.facts[m[1]]) problems.push(path + ": unknown fact {{" + m[1] + "}}");
    const bare = s.replace(/\{\{[^}]+\}\}/g, "").replace(/\]\([^)]*\)/g, "]").replace(/\{hours\}/g, "");
    if (/\d/.test(bare)) problems.push(path + ": copy has a raw number; put it in a fact with proof: " + JSON.stringify(s.slice(0, 90)));
  }
  // corpora
  const rendered = [];
  for (const s of allStrings({ ui: t.ui, pages: t.pages, projects: t.projects, facts: t.facts, meta: t.meta, offers: t.offers || [] })) {
    try { rendered.push(norm(s.includes("{{") ? plain(t, s) : s)); } catch { rendered.push(norm(s)); }
    rendered.push(norm(s));
  }
  for (const id of Object.keys(t.facts)) rendered.push(id);
  for (const p of t.projects) rendered.push(p.id);
  const corpus = "\n" + rendered.join("\n") + "\n";
  // Figures a page may show: the numbers inside fact values, project names and
  // lines, and the build date. Proof locations (urls, paths, pointers) may show
  // their own digits only as a whole, on the sources page.
  const figureSource = [...Object.values(t.facts).map((f) => f.value), ...t.projects.flatMap((p) => [p.name, p.line]), t.meta.updated];
  const figureSet = new Set(figureSource.flatMap((s) => String(s).match(NUM) || []));
  const proofStrings = new Set([...Object.values(t.facts).flatMap((f) => f.proof || []), ...t.projects.flatMap((p) => p.proof || [])]
    .flatMap((p) => [p.url, p.path, p.pointer, p.from, p.run].filter(Boolean).map(norm)));
  const figures = { includes: (n) => figureSet.has(n) };
  const banned = (t.banned || []).map((b) => ({ re: new RegExp(b.pattern, "i"), why: b.why, pattern: b.pattern }));
  const lockedLine = t.facts[t.locked.payment_line_fact].value;
  const payRe = new RegExp(t.locked.payment_wording, "i");
  const built = files || buildAll(t);
  // stale
  for (const [rel, body] of Object.entries(built)) {
    const file = join(SITE, rel);
    if (!existsSync(file) || readFileSync(file, "utf8") !== body) problems.push(rel + ": built file is stale; run node docs/site/scripts/build-site.mjs");
  }
  const kept = new Set(t.kept.files);
  for (const f of kept) if (!existsSync(join(SITE, f))) problems.push("kept page missing: " + f);
  const generated = new Map(t.pages.map((p) => [p.path, p]));
  for (const p of t.pages) generated.set(p.path.replace(/\/$/, "") || "/", p);
  const redirects = { ...t.redirects, ...t.gone_updates };
  const idsByPath = new Map();
  for (const p of t.pages) {
    const html = built[p.file];
    idsByPath.set(p.path.replace(/\/$/, "") || "/", new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
  }
  for (const p of t.pages) {
    const html = built[p.file];
    const where = p.path;
    if (!html.includes(BUILD_MARK)) problems.push(where + ": missing build mark");
    const text = pageText(html);
    for (const node of text.all) {
      if (!corpus.includes(node) && !rendered.some((r) => r.includes(node))) problems.push(where + ": text not in truth.json: " + JSON.stringify(node.slice(0, 80)));
      if (!proofStrings.has(node)) for (const n of node.match(NUM) || []) if (!figures.includes(n)) problems.push(where + ": figure " + n + " is not a fact in truth.json");
    }
    const joined = text.all.join("\n");
    for (const b of banned) if (b.re.test(joined)) problems.push(where + ": banned (" + b.why + "): /" + b.pattern + "/");
    if (payRe.test(joined) && !joined.includes(lockedLine)) problems.push(where + ": payment wording without the locked line " + JSON.stringify(lockedLine));
    if ((t.locked.no_rider_pages || []).includes(p.path) && /\bRider\b/.test(joined)) problems.push(where + ": must not mention Rider");
    for (const m of html.matchAll(/\shref="([^"]+)"/g)) {
      const href = decode(m[1]);
      if (!href.startsWith("/")) continue;
      const [pathPart, hash] = href.split("#");
      const clean = pathPart.split("?")[0];
      const key = clean.replace(/\/$/, "") || "/";
      if (redirects[key]) { problems.push(where + ": links to retired path " + href + " (use " + redirects[key] + ")"); continue; }
      if (!resolvesLocal(t, clean, kept, generated)) problems.push(where + ": broken link " + href);
      if (hash && idsByPath.has(key) && !idsByPath.get(key).has(hash)) problems.push(where + ": link to missing anchor " + href);
    }
  }
  // (c) discovery files
  for (const rel of ["llms.txt", "llms-full.txt", "agents.txt", ".well-known/agents.txt", "ai.txt", "humans.txt", "robots.txt", "sitemap.xml"]) {
    const body = built[rel];
    for (const b of banned) if (b.re.test(body)) problems.push(rel + ": banned (" + b.why + "): /" + b.pattern + "/");
    if (rel.endsWith(".txt") && rel !== "robots.txt" && rel !== "humans.txt" && rel !== "ai.txt") {
      for (const line of body.split("\n")) for (const n of line.replace(/https?:\/\/\S+/g, "").match(NUM) || []) if (!figures.includes(n)) problems.push(rel + ": figure " + n + " is not a fact in truth.json");
      if (payRe.test(body) && !body.includes(lockedLine)) problems.push(rel + ": payment wording without the locked line");
    }
  }
  for (const path of sitemapPaths(t)) {
    const key = path.replace(/\/$/, "") || "/";
    if (redirects[key]) problems.push("sitemap.xml: lists retired path " + path);
    if (!resolvesLocal(t, path, kept, generated)) problems.push("sitemap.xml: dead entry " + path);
  }
  for (const [src, dst] of Object.entries(redirects)) {
    const key = src.replace(/\/$/, "") || "/";
    if (generated.has(key) || generated.has(src)) problems.push("redirect " + src + " would hide a live page");
    const dpath = dst.split("#")[0];
    if (!generated.has(dpath) && !generated.has(dpath + "/")) problems.push("redirect " + src + " -> " + dst + " does not land on a new page");
    const file = src.replace(/^\//, "");
    if (file.endsWith(".html") && existsSync(join(SITE, file)) && !kept.has(file)) problems.push("redirect " + src + " but the old file still exists");
  }
  return problems;
}

export async function checkOnline(t = loadTruth()) {
  const problems = [];
  const seen = new Map();
  const items = [...Object.entries(t.facts).map(([id, f]) => ["fact " + id, f.proof]), ...t.projects.map((p) => ["project " + p.id, p.proof])];
  for (const [owner, proofs] of items) {
    for (const p of proofs) {
      if (p.type !== "url") continue;
      const target = p.raw || p.url;
      if (!seen.has(target)) {
        seen.set(target, (async () => {
          try {
            const r = await fetch(target, { headers: { "user-agent": "slidphilabs-truth-check (corey@slidphilabs.com)" }, signal: AbortSignal.timeout(20000) });
            return { status: r.status, body: norm(await r.text()) };
          } catch (e) { return { status: 0, body: "", error: String(e) }; }
        })());
      }
      const res = await seen.get(target);
      if (res.status !== 200) problems.push(owner + ": " + target + " answered " + res.status);
      else if (!res.body.includes(norm(p.contains))) problems.push(owner + ": " + target + " does not contain " + JSON.stringify(p.contains));
    }
  }
  return problems;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const problems = checkTruth();
  if (process.argv.includes("--online")) problems.push(...(await checkOnline()));
  if (problems.length) {
    console.error(problems.length + " problem(s):\n- " + problems.join("\n- "));
    process.exit(1);
  }
  console.log("truth check passed" + (process.argv.includes("--online") ? " (with online proofs)" : ""));
}
