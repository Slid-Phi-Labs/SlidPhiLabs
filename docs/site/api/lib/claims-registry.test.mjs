/** Claims/pricing generation tests. Dual license: AGPL-3.0-or-later OR Commercial. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildClaims, validateClaims, renderPricingData, renderClaims, checkDrift, GENERATED_HEADER,
} from "./claims-registry.mjs";

const SITE = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const pricing = JSON.parse(readFileSync(join(SITE, "pricing.json"), "utf8"));

test("claims derive from pricing.json only; every claim labeled; disputed excluded", () => {
  const built = buildClaims(pricing);
  assert.equal(built.ok, true);
  assert.ok(built.claims.length > 50);
  assert.equal(validateClaims(built.claims).ok, true);
  for (const c of built.claims) {
    assert.ok(["measured", "assumption", "hypothesis"].includes(c.label), c.id);
    assert.ok(c.source.startsWith("pricing.json:"), c.id);
  }
  assert.equal(built.claims.some((c) => c.id.includes("teachaid") && c.id.startsWith("product.")), false);
  const hq = built.claims.find((c) => c.id === "product.agenthq");
  assert.ok(hq, "agenthq claim present");
  assert.equal(hq.value, "hq-month");
  const hqMath = built.claims.find((c) => c.id === "math.hq_month");
  assert.equal(hqMath.value, 29.99);
});

test("generated files on disk are fresh (drift check)", () => {
  const pricingData = readFileSync(join(SITE, "assets", "pricing-data.mjs"), "utf8");
  const claims = readFileSync(join(SITE, "claims.json"), "utf8");
  assert.ok(pricingData.startsWith(GENERATED_HEADER));
  const drift = checkDrift(pricing, { pricingData, claims });
  assert.equal(drift.ok, true, `drift: ${drift.drift.join(",")} — run gen-pricing.mjs`);
  const parsed = JSON.parse(claims);
  assert.equal(parsed.generated_from, "pricing.json");
  assert.equal(parsed.claims.length, buildClaims(pricing).claims.length);
});

test("render is deterministic and round-trips the pricing object", async () => {
  assert.equal(renderPricingData(pricing), renderPricingData(pricing));
  assert.equal(renderClaims(pricing), renderClaims(pricing));
  const mod = await import(join(SITE, "assets", "pricing-data.mjs").replace(/\\/g, "/").replace(/^/, "file:///"));
  assert.deepEqual(mod.PRICING, pricing);
});
