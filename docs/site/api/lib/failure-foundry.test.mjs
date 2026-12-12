import { test } from "node:test"; import assert from "node:assert/strict";
import { generateFailurePack, MUTATORS, SAMPLE_SEED_CASES } from "./failure-foundry.mjs";
import { verifyPack } from "./fixture-seeds.mjs";
test("allowed: pack is deterministic, manifest verifies, every mutator present per seed", () => {
  const a = generateFailurePack({}); const b = generateFailurePack({});
  assert.equal(a.ok, true); assert.equal(a.verified, true); assert.deepEqual(a.manifest, b.manifest);
  assert.equal(a.cases.length, SAMPLE_SEED_CASES.length * MUTATORS.length);
  assert.equal(verifyPack(a.manifest, (f) => a.files[f]).ok, true);
  // digest_flip really falsifies the digest field; truncate really shortens
  const flip = JSON.parse(a.files["cases/digest-digest_flip.json"]); assert.equal(flip.sha256, "0".repeat(64));
  assert.ok(a.files["cases/greet-truncate.json"].length < JSON.stringify(SAMPLE_SEED_CASES[0].body).length);
});
test("declined: tampered pack content fails verification", () => {
  const a = generateFailurePack({});
  assert.equal(verifyPack(a.manifest, () => "tampered").ok, false);
});
