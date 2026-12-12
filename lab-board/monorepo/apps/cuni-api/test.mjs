import { test } from "node:test";
import assert from "node:assert/strict";
import { silentErrors, scanSource } from "./index.mjs";

test("cuni api package flags a money float", () => {
  assert.equal(silentErrors("const price = 1.5").length, 1);
});

test("cuni api contract: exact-money and empty inputs are clean", () => {
  assert.deepEqual(silentErrors("const priceCents = 125"), []);
  assert.deepEqual(silentErrors(""), []);
  assert.deepEqual(silentErrors(null), []);
  assert.deepEqual(silentErrors(undefined), []);
});

test("cuni api flags local time and crypto floats", () => {
  const rules = silentErrors(
    "const at = new Date(); const wei = 1.5",
  ).map((row) => row.rule);
  assert.ok(rules.includes("time-local"));
  assert.ok(rules.includes("crypto-float"));
});

test("cuni api observability: scan receipt never carries source", () => {
  const seen = [];
  const source = "const price = 1.5; // do-not-log-me";
  const { findings, receipt } = scanSource(source, {
    correlation_id: "cuni-test-1",
    onReceipt: (r) => seen.push(r),
  });
  assert.equal(findings.length, 1);
  assert.equal(receipt.correlation_id, "cuni-test-1");
  assert.equal(receipt.fn, "silentErrors");
  assert.equal(receipt.ok, true);
  assert.equal(receipt.finding_count, 1);
  assert.match(receipt.source_sha256, /^[0-9a-f]{64}$/);
  assert.equal(typeof receipt.duration_ms, "number");
  assert.deepEqual(seen, [receipt]);
  assert.equal(JSON.stringify(receipt).includes("do-not-log-me"), false);
});

test("cuni api recovery: scans are pure and safe to re-run", () => {
  const source = "const amount = 2.5";
  assert.deepEqual(scanSource(source).findings, scanSource(source).findings);
  assert.deepEqual(scanSource(null).findings, []);
});
