/** Price-truth sweep (LAB50 step 39). Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 *
 * pricing.json is the only price source. Value-level checks compare imported
 * code constants against it; text-level checks prove the published pages and
 * discovery blurbs carry the same numbers. Any price edit must start in
 * pricing.json and update the surface, or this suite fails.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  FREE_GB, FREE_WINDOW, CENTS_PER_GB, DEFAULT_CAP_CENTS,
} from "../suite-pricing.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const pricing = JSON.parse(readFileSync(join(root, "pricing.json"), "utf8"));
const math = pricing.math;
const text = (rel) => readFileSync(join(root, rel), "utf8");

// ---- value level: code constants equal the JSON source ----

test("suite meter constants match pricing.json suite", () => {
  assert.equal(CENTS_PER_GB / 100, pricing.suite.usd_per_gb_after_free);
  assert.equal(FREE_GB, pricing.suite.free_cap_gb);
  assert.equal(FREE_WINDOW, pricing.suite.window);
  assert.equal(DEFAULT_CAP_CENTS / 100, pricing.suite.cap_default_usd);
});

// ---- text level: published surfaces carry the same numbers ----

const cases = [
  ["pricing.html", new RegExp("\\$" + pricing.products.chamber.plans.month.usd + " a month"), "pricing chamber month"],
  ["pricing.html", new RegExp("\\$" + pricing.products.chamber.plans.year.usd + " a year"), "pricing chamber year"],
  ["pricing.html", new RegExp("\\$" + pricing.products.cuni.exception.usd + " a year"), "pricing cuni closed-app"],
  ["pay.html", /Chamber \$20\/mo/, "pay chamber month"],
  ["pay.html", /\$200\/yr/, "pay chamber year"],
  ["pay.html", /Rider Solo \$12/, "pay rider solo"],
  ["pay.html", /Team \$49/, "pay rider team"],
  ["pay.html", /Fleet \$199/, "pay rider fleet"],
  ["api/agent.js", /\$120\/year/, "agent rider solo annual"],
  ["api/agent.js", /bundle \$899/, "agent lab pass"],
  ["api/agent.js", /\$0\.05 per check/, "agent cuni check"],
  ["api/agent.js", /\$0\.02 per fetch/, "agent quikgater"],
];

for (const [file, re, label] of cases) {
  test(`price present: ${label} (${file})`, () => {
    assert.match(text(file), re, `${label} missing or drifted in ${file}`);
  });
}

test("agent catalog amounts match pricing.json math", () => {
  const agent = text("api/agent.js");
  assert.match(agent, new RegExp(`"rider-solo"[\\s\\S]{0,200}usd: "${math.rider_solo}"`));
  assert.match(agent, new RegExp(`"rider-team"[\\s\\S]{0,200}usd: "${math.rider_team}"`));
  assert.match(agent, new RegExp(`"rider-fleet"[\\s\\S]{0,200}usd: "${math.rider_fleet}"`));
  assert.match(agent, new RegExp(`"lab-pass"[\\s\\S]{0,200}usd: "${math.lab_pass_year}"`));
  assert.match(agent, new RegExp(`"warrant-addon"[\\s\\S]{0,200}usd: "${math.warrant_addon}"`));
  assert.match(agent, new RegExp(`"chamber-month"[\\s\\S]{0,200}usd: "${math.chamber_month}"`));
});

test("spl-pay-per-suite copy carries no per-GB meter (LAB50 step 41)", () => {
  const pkgRoot = join(root, "..", "..", "packages", "spl-pay-per-suite");
  const readme = readFileSync(join(pkgRoot, "README.md"), "utf8");
  assert.doesNotMatch(readme, /\$0\.25\/GB/, "README must not advertise a per-GB meter");
  assert.ok(!existsSync(join(pkgRoot, "src", "quote.mjs")), "per-GB quote module must stay removed");
  assert.ok(!readme.includes("2 GB/month") && !readme.includes("8c") && !readme.includes("100 GB free") && !readme.includes("6.9 GB") && !readme.includes("$0.05/GB"),
    "stale 2 GB / 8c / 100 GB free / 6.9 GB / 5c copy must not return");
});

// mcp-service.html was retired in the truth rebuild; the built pricing page
// is checked above and proven against pricing.json by scripts/check-truth.mjs.

test("openapi carries no rogue price", () => {
  const spec = text("openapi.yaml");
  const allowed = new Set(Object.values(math).filter((v) => typeof v === "number"));
  for (const m of spec.matchAll(/\$(\d+(?:\.\d+)?)/g)) {
    assert.ok(allowed.has(Number(m[1])), `openapi price $${m[1]} not in pricing.json math`);
  }
});
