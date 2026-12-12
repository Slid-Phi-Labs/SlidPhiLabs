import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { ANONYMOUS_PATHS, PROTECTED_PREFIXES, sitePqDecision } from "./pq-sentinels-gate.mjs";

const siteRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

function publicRoutes() {
  const found = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === "node_modules" || entry.name.startsWith(".")) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith(".html")) found.push(full);
    }
  };
  walk(siteRoot);
  return found
    .map((full) => {
      let rel = path.relative(siteRoot, full).split(path.sep).join("/");
      if (rel.endsWith("/index.html")) rel = rel.slice(0, -"/index.html".length);
      else if (rel === "index.html") rel = "";
      else if (rel.endsWith(".html")) rel = rel.slice(0, -".html".length);
      return `/${rel}`.replace(/\/+/g, "/");
    })
    .sort();
}

test("betterment x100 keeps one hundred public pages off the sentinel door", () => {
  const prev = process.env.SITE_PQ_SENTINELS;
  process.env.SITE_PQ_SENTINELS = "1";
  try {
    const routes = publicRoutes().filter((route) => {
      const folded = route.toLowerCase().replace(/\/$/, "") || "/";
      if (ANONYMOUS_PATHS.has(folded)) return false;
      return !PROTECTED_PREFIXES.some((prefix) => folded === prefix || folded.startsWith(`${prefix}/`));
    });
    assert.ok(routes.length >= 100, `site has ${routes.length} open html routes`);
    const locked = routes.slice(0, 100);
    assert.equal(locked.length, 100);
    for (const route of locked) {
      const decision = sitePqDecision({ path: route, headers: {} });
      assert.equal(decision.ok, true, route);
      assert.equal(decision.reason, "public", route);
      assert.equal(decision.module_certificate, null);
    }
  } finally {
    if (prev === undefined) delete process.env.SITE_PQ_SENTINELS;
    else process.env.SITE_PQ_SENTINELS = prev;
  }
});

test("the token ladder and PCC prices stay on the book", () => {
  const book = JSON.parse(fs.readFileSync(path.join(siteRoot, "pricing.json"), "utf8"));
  const packs = book.products.arn.packs;
  assert.equal(packs["arn-tokens-20"].tokens, 2100);
  assert.equal(packs["arn-tokens-20"].amount_cents, 2000);
  assert.equal(packs["arn-tokens-60"].tokens, 7500);
  assert.equal(packs["arn-tokens-60"].amount_cents, 6000);
  assert.equal(book.products.pcc.plans.pro_month.usd, 25);
  assert.equal(book.products.pcc.plans.pro_year.usd, 250);
  assert.equal(book.products.pcc.meter.usd_per_gb_input, 0.25);
});

test("the gate does not claim a module certificate", () => {
  const source = fs.readFileSync(new URL("./pq-sentinels-gate.mjs", import.meta.url), "utf8");
  assert.match(source, /MODULE_CERTIFICATE = null/);
  assert.doesNotMatch(source, /FIPS 140-3 certified/i);
  assert.doesNotMatch(source, /CAVP certified/i);
});
