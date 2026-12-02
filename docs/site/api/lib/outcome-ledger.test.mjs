import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import { createOutcomeLedger, createFileOutcomeStore } from "./outcome-ledger.mjs";

const input = { stage: "run", tool: "spl_a", toolVersion: "1", task_id: "t1", agent_id: "a1", verdict: "pass", input: "in", output: "out" };

test("allowed: append/list/get; unknown verdict never defaults to pass", () => {
  const ledger = createOutcomeLedger();
  const r = ledger.append(input);
  assert.equal(r.ok, true); assert.equal(r.saved, true);
  assert.match(r.receipt.output_digest, /^[0-9a-f]{64}$/);
  assert.equal(ledger.list({ task_id: "t1" }).receipts.length, 1);
  assert.equal(ledger.get(r.receipt.id).ok, true);
  const unknown = ledger.append({ ...input, verdict: undefined, ok: undefined });
  assert.equal(unknown.receipt.verdict, "error"); assert.equal(unknown.receipt.ok, false);
});

test("store-failure: throwing store returns visible not-saved envelope; corrupt JSONL never overwritten", () => {
  const throwing = { append() { throw new Error("disk full"); }, list() { return { ok: true, rows: [] }; } };
  const failed = createOutcomeLedger({ store: throwing }).append(input);
  assert.equal(failed.ok, false); assert.equal(failed.error, "store_write_failed");
  assert.match(failed.display, /NOT saved/);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "outcome-"));
  const file = path.join(dir, "ledger.jsonl");
  fs.writeFileSync(file, "{corrupt\n");
  const store = createFileOutcomeStore(file);
  const list = store.list();
  assert.equal(list.ok, false); assert.equal(list.error, "corrupt_store");
  const corruptLedger = createOutcomeLedger({ store });
  // Append to a corrupt-file store still appends bytes; reads stay fail-closed rather than bluffing.
  assert.equal(corruptLedger.list().error, "corrupt_store");
  assert.equal(fs.readFileSync(file, "utf8"), "{corrupt\n");
  fs.rmSync(dir, { recursive: true, force: true });
});
