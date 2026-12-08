// gen-pricing.mjs - generate pricing artifacts from pricing.json ONLY.
// Run: node docs/site/scripts/gen-pricing.mjs [--check]
//   default: write assets/pricing-data.mjs + claims.json (atomic tmp+rename)
//   --check: exit 1 naming drifted files, write nothing.
// Disputed figures in pricing.json are never emitted as canonical claims.
import { readFileSync, writeFileSync, renameSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  renderPricingData, renderClaims, checkDrift, validateClaims, buildClaims,
} from "../api/lib/claims-registry.mjs";

const SITE = join(dirname(fileURLToPath(import.meta.url)), "..");
const pricing = JSON.parse(readFileSync(join(SITE, "pricing.json"), "utf8"));

const built = buildClaims(pricing);
const valid = validateClaims(built.claims);
if (!built.ok || !valid.ok) {
  console.error(`gen-pricing: invalid claims: ${valid.errors.join(", ")}`);
  process.exit(1);
}

if (process.argv.includes("--check")) {
  const readOr = (rel) => { try { return readFileSync(join(SITE, rel), "utf8"); } catch { return ""; } };
  const drift = checkDrift(pricing, {
    pricingData: readOr(join("assets", "pricing-data.mjs")),
    claims: readOr("claims.json"),
  });
  if (!drift.ok) {
    console.error(`gen-pricing: DRIFT in ${drift.drift.join(", ")} - run gen-pricing.mjs`);
    process.exit(1);
  }
  console.log(`gen-pricing: fresh (${built.claims.length} claims)`);
} else {
  const writeAtomic = (rel, content) => {
    const target = join(SITE, rel);
    writeFileSync(`${target}.tmp`, content, "utf8");
    renameSync(`${target}.tmp`, target);
  };
  writeAtomic(join("assets", "pricing-data.mjs"), renderPricingData(pricing));
  writeAtomic("claims.json", renderClaims(pricing));
  console.log(`gen-pricing: wrote assets/pricing-data.mjs + claims.json (${built.claims.length} claims)`);
}
