/** Board-count tests (LAB50 step 45, rebuilt for the truth site). Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 *
 * silesia.json still records the old board, but the Silesia totals were
 * withdrawn on 2026-11-26 (pricing.json). The built site must not show the
 * withdrawn PCC, pulsar or champ totals; the only Silesia figure it may show
 * is the TNSSRC 0.1.0 total, which is on the public benchmark page.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { buildAll, loadTruth } from "../../scripts/build-site.mjs";

const site = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const text = (rel) => readFileSync(join(site, rel), "utf8");
const ledger = JSON.parse(text("silesia.json"));
const pricing = JSON.parse(text("pricing.json"));

test("withdrawn Silesia totals are nulled in the ledger", () => {
  assert.equal(ledger.totals.tnssrc.packed_bytes, null);
  assert.equal(ledger.totals.pcc.packed_bytes, null);
  assert.match(ledger.totals.tnssrc.status, /withdrawn/);
  assert.match(ledger.totals.pcc.status, /withdrawn/);
  assert.equal(ledger.totals.pulsar.packed_bytes, null); // withdrawn 2026-11-26
  assert.equal(ledger.totals.champ.packed_bytes, 50541135);
  for (const [engine, t] of Object.entries(ledger.totals)) {
    if (typeof t.packed_bytes === "number") assert.equal(t.decode_ok, 12, engine);
  }
  assert.match(pricing.products.tnssrc.silesia_status, /withdrawn 2026-11-26/);
});

test("withdrawn totals stay off every built surface", () => {
  for (const rel of Object.keys(buildAll())) {
    const body = text(rel);
    for (const stamp of ["43,724,575", "43724575", "51,498,645", "55,745,438", "50,541,135", "51498645", "55745438", "50541135"]) {
      assert.ok(!body.includes(stamp), rel + " shows withdrawn total " + stamp);
    }
  }
});

test("TNSSRC keeps the locked figure in truth.json, unpublished, and off the site", () => {
  const truth = loadTruth();
  assert.equal(truth.facts["tnssrc.bytes"].value, "43,724,575");
  assert.equal(truth.facts["tnssrc.bytes"].published, false);
  assert.ok(!text("about.html").includes("43,724,575"));
});

test("phantom 45,813,567 appears nowhere", () => {
  const hits = [];
  const walk = (dir) => {
    for (const f of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, f.name);
      if (f.isDirectory()) {
        if (f.name === "node_modules" || f.name === ".git") continue;
        walk(p);
      } else if (/\.(html|js|mjs|json|txt|md)$/.test(f.name)) {
        // *.test.mjs fixtures name the phantom to ban it (see
        // suite-pricing.test.mjs); they are the ban, not the violation.
        if (f.name.endsWith(".test.mjs")) continue;
        if (readFileSync(p, "utf8").includes("45,813,567")) hits.push(p);
      }
    }
  };
  walk(site);
  assert.deepEqual(hits, []);
});
