import { test } from "node:test";
import assert from "node:assert/strict";
import { silentErrors } from "./silent-rules.mjs";

test("money float is a silent error and cents are not", () => {
  assert.equal(silentErrors("const price = 1.25").some((row) => row.rule === "money-float"), true);
  assert.equal(silentErrors("const priceCents = 125").some((row) => row.rule === "money-float"), false);
});

// Honesty gap (documented, not tightened): exactMoney is whole-source.
// A money float is suppressed if bigint/Decimal/cents appears anywhere
// in the same text, even on another line or in a comment.
test("money-float honesty gap: whole-source exactMoney suppressor", () => {
  const mixed =
    "const price = 1.25;\n// prefer cents for ledger rows\nconst note = 'cents';";
  assert.equal(
    silentErrors(mixed).some((row) => row.rule === "money-float"),
    false,
    "gap: 'cents' anywhere suppresses money-float for the whole source",
  );
  assert.equal(
    silentErrors("const price = 1.25; const x = Decimal(1)").some(
      (row) => row.rule === "money-float",
    ),
    false,
  );
});

test("bare Date and a float token amount are silent errors", () => {
  const rows = silentErrors("const t = new Date(); const lamports = 1.5");
  assert.deepEqual(rows.map((row) => row.rule).sort(), ["crypto-float", "time-local"]);
});

test("hot path timed prove: 1000 mixed scans inside a generous budget", (t) => {
  // Representative ~4 KB corpus: one finding of each rule plus clean code.
  const unit =
    "const price = 19.99;\nconst at = new Date();\n" +
    "const lamports = 1.5;\nconst priceCents = 1999;\n";
  const corpus = unit.repeat(Math.ceil(4096 / unit.length));
  const started = performance.now();
  let findings = 0;
  for (let i = 0; i < 1000; i++) findings += silentErrors(corpus).length;
  const duration_ms = Math.round((performance.now() - started) * 1000) / 1000;
  const per_scan_ms = Math.round((duration_ms / 1000) * 1000) / 1000;
  t.diagnostic(
    `hot-path duration_ms=${duration_ms} scans=1000 per_scan_ms=${per_scan_ms} corpus_bytes=${corpus.length}`,
  );
  assert.equal(findings, 3000);
  assert.ok(duration_ms < 5000, `hot path too slow: ${duration_ms}ms`);
});
