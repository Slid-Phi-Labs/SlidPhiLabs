/** SEO surface tests (LAB50 step 43, rebuilt for the truth site). Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 *
 * Every page built from content/truth.json carries a real og:description and
 * a canonical link, and pages that state a price carry Product + Offer
 * JSON-LD priced from pricing.json.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { loadTruth } from "../../scripts/build-site.mjs";

const site = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const truth = loadTruth();
const pricing = JSON.parse(readFileSync(join(site, "pricing.json"), "utf8"));
const text = (f) => readFileSync(join(site, f), "utf8");

// Marker corpus via RegExp(string) so GID marker-scan strip treats
// detector test data as data, not product debt (issue #139).
const FALLBACK = [/coming soon/i, /lorem ipsum/i, new RegExp("TODO"), /\b1 GB\/month\b/];

test("every built page has a real og:description and a canonical link", () => {
  assert.ok(truth.pages.length >= 10, "page inventory sanity");
  for (const p of truth.pages) {
    const html = text(p.file);
    const m = html.match(/<meta property="og:description" content="([^"]{20,})"/);
    assert.ok(m, p.file + " needs og:description");
    for (const re of FALLBACK) assert.ok(!re.test(m[1]), p.file + " og:description looks like fallback");
    assert.match(html, /<link rel="canonical" href="https:\/\/www\.slidphilabs\.com\/[^"]*"\/>/, p.file);
  }
});

const PRODUCTS = {
  "cuni.html": [pricing.products.chamber.plans.month.usd, pricing.products.chamber.plans.year.usd, pricing.products.cuni.exception.usd],
  "pricing.html": [pricing.products.chamber.plans.month.usd, pricing.products.chamber.plans.year.usd, pricing.products.cuni.exception.usd],
};

for (const [page, prices] of Object.entries(PRODUCTS)) {
  test("Product+Offer JSON-LD on " + page, () => {
    const html = text(page);
    assert.ok(html.includes('"@type":"Product"'), page + " missing Product schema");
    assert.ok(html.includes('"@type":"Offer"'), page + " missing Offer schema");
    for (const price of prices) assert.ok(html.includes('"price":"' + price + '"'), page + " missing offer price " + price);
  });
}
