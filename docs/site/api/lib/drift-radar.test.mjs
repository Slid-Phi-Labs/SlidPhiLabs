import { test } from "node:test"; import assert from "node:assert/strict";
import { diffSnapshots, evaluateDrift, SAMPLE_SNAPSHOTS } from "./drift-radar.mjs";
test("allowed: sample diff finds added/changed; threshold breach yields finding, cooldown suppresses repeat", () => {
  const d = diffSnapshots(SAMPLE_SNAPSHOTS);
  assert.equal(d.ok, true); assert.deepEqual(d.added, ["routes.b"]); assert.ok(d.changed.some((c) => c.key === "price_cents" && c.delta === 50));
  const store = new Map();
  const first = evaluateDrift({ ...SAMPLE_SNAPSHOTS, thresholds: { price_cents: 10 } }, { store, nowMs: 1000, cooldownMs: 5000 });
  assert.equal(first.drifted, true);
  const second = evaluateDrift({ ...SAMPLE_SNAPSHOTS, thresholds: { price_cents: 10 } }, { store, nowMs: 2000, cooldownMs: 5000 });
  assert.equal(second.drifted, false);
});
test("declined: below-threshold drift is quiet; missing snapshot fails closed", () => {
  assert.equal(evaluateDrift({ ...SAMPLE_SNAPSHOTS, thresholds: { price_cents: 100 } }).drifted, false);
  assert.equal(diffSnapshots({ before: {} }).ok, false); assert.equal(evaluateDrift({}).ok, false);
});
