import { test } from "node:test"; import assert from "node:assert/strict";
import { runRouteBench, SAMPLE_ROUTE_CASES, sampleRoutes } from "./route-bench.mjs";
test("allowed: sample bench grades both routes with CIs and ranks exact first", () => {
  const r = runRouteBench({ cases: SAMPLE_ROUTE_CASES }, { routes: sampleRoutes });
  assert.equal(r.ok, true); assert.equal(r.best, "exact"); assert.equal(r.routes[0].k, 4);
  assert.ok(r.routes[0].ci.lo <= r.routes[0].rate && r.routes[0].ci.hi >= 0);
  const pre = runRouteBench({ cases: SAMPLE_ROUTE_CASES, answers: [{ route: "ext", case_id: "c1", answer: "4" }] });
  assert.equal(pre.routes[0].route, "ext");
});
test("declined: custom cases with no routes/answers, and a throwing route, fail closed", () => {
  assert.equal(runRouteBench({ cases: SAMPLE_ROUTE_CASES }).ok, false);
  assert.equal(runRouteBench({ cases: SAMPLE_ROUTE_CASES }, { routes: { boom() { throw new Error("x"); } } }).reason, "route_threw");
});
