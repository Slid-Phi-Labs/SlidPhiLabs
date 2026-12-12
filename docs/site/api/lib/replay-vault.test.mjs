import { test } from "node:test"; import assert from "node:assert/strict";
import { createReplayVault, sampleTrace } from "./replay-vault.mjs";
test("allowed: put/get/replay a sample trace deterministically", () => {
  const v = createReplayVault(); const p = v.put(sampleTrace());
  assert.equal(p.ok, true); assert.equal(p.saved, true); assert.equal(v.get(p.id).ok, true);
  const r = v.replay(p.id); assert.equal(r.ok, true); assert.equal(r.replayed, 2);
});
test("declined: divergent stage -> replay_diverged at index; throwing store -> visible NOT saved", () => {
  const v = createReplayVault();
  const bad = v.replay(sampleTrace(), { stages: { upper: (x) => x, bang: (x) => `${x}!` } });
  assert.equal(bad.ok, false); assert.equal(bad.reason, "replay_diverged"); assert.equal(bad.at_index, 0);
  const throwing = { put() { throw new Error("disk full"); }, get() { return { ok: true, row: null }; } };
  const failed = createReplayVault({ store: throwing }).put(sampleTrace());
  assert.equal(failed.ok, false); assert.equal(failed.error, "store_write_failed"); assert.match(failed.display, /NOT saved/);
  assert.equal(createReplayVault().put({}).ok, false);
});
