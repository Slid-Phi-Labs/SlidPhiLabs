/**
 * Failure Foundry 0.1.0 - deterministic adversarial fixture packs.
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 * Output format is fixture-seeds pack.json manifest (sha256 per case).
 * No live target is attacked: packs are local fixtures for offline tests.
 */
import { createPackManifest, verifyPack, sha256Bytes } from "./fixture-seeds.mjs";

export const FAILURE_FOUNDRY_VERSION = "0.1.0";
export const FAILURE_FOUNDRY_TOOL = "spl_agentops_failure_foundry";
export const SAMPLE_SEED_CASES = Object.freeze([
  { id: "greet", body: { hello: "world", n: 1 } },
  { id: "digest", body: { payload: "result", sha256: sha256Bytes("result") } },
]);
export const MUTATORS = Object.freeze(["truncate", "key_inject", "digest_flip", "replay", "malformed"]);

function mutate(mutator, text, body) {
  if (mutator === "truncate") return text.slice(0, Math.max(1, Math.floor(text.length / 2)));
  if (mutator === "malformed") return text.replace("}", "");
  if (mutator === "replay") return text; // identical bytes: consumer must reject a second consume
  const obj = JSON.parse(text);
  if (mutator === "key_inject") obj.__injected = "unexpected";
  if (mutator === "digest_flip") obj.sha256 = "0".repeat(64);
  return JSON.stringify(obj);
}

/** generateFailurePack({seedCases?, pack_id?, suite?}) -> {manifest, files, cases[]}. Never throws. */
export function generateFailurePack(input = {}, _adapters = {}) {
  const seeds = Array.isArray(input?.seedCases) && input.seedCases.length ? input.seedCases : SAMPLE_SEED_CASES;
  const files = {}; const cases = []; let counter = 0;
  try {
    for (const seed of seeds) {
      const base = typeof seed.body === "string" ? seed.body : JSON.stringify(seed.body ?? {});
      for (const mutator of MUTATORS) {
        counter++;
        const file = `cases/${String(seed.id || "seed").replace(/[^a-z0-9_-]/gi, "_")}-${mutator}.json`;
        files[file] = mutate(mutator, base, seed.body);
        cases.push({ case_id: `ff_${String(counter).padStart(4, "0")}`, seed_id: String(seed.id || "seed"), mutator, file, expect: mutator === "replay" ? "reject_second_consume" : "reject_or_flag" });
      }
    }
  } catch (e) { return { ok: false, reason: "mutation_failed", detail: String(e?.message || e).slice(0, 200), tool: FAILURE_FOUNDRY_TOOL, version: FAILURE_FOUNDRY_VERSION }; }
  const m = createPackManifest({ pack_id: String(input?.pack_id || "failure-foundry-sample"), suite: String(input?.suite || "adversarial"), files });
  if (!m.ok) return { ok: false, reason: m.error, tool: FAILURE_FOUNDRY_TOOL, version: FAILURE_FOUNDRY_VERSION };
  const verified = verifyPack(m.manifest, (f) => files[f]);
  return { ok: true, manifest: m.manifest, files, cases, verified: verified.ok, tool: FAILURE_FOUNDRY_TOOL, version: FAILURE_FOUNDRY_VERSION, provenance: { label: "measured", source: "deterministic mutators; no RNG" }, input_digest: sha256Bytes(JSON.stringify(seeds)), output_digest: sha256Bytes(JSON.stringify(m.manifest)) };
}
