import assert from "node:assert/strict";
import test from "node:test";
import { runRedBlue } from "./sentinel-demo.mjs";

test("red probes meet the blue gate", () => {
  const report = runRedBlue();
  assert.equal(report.ok, true);
  assert.equal(report.product, "Slid Phi Sentinel Gate");
  assert.equal(report.buyer, "blue teams");
  assert.equal(report.fee, null);
  assert.equal(report.module_certificate, null);
  assert.equal(report.held, report.probes);
  assert.equal(report.probes, 10);
  for (const row of report.rows) assert.equal(row.held, true, row.name);
});
