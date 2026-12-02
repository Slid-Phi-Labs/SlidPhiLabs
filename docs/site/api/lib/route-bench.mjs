/**
 * RouteBench 0.1.0 - score candidate routes on fixed cases with Wilson CIs.
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 * Fixtures are PUBLIC-STATIC (memorizable): scores are comparability data,
 * not capability claims. Live model/peer calls are unresolved; route fns
 * or precomputed answers arrive via adapters/input only.
 */
import { wilson, isTie } from "./benchhaus.mjs";
import { sha256hex } from "./context-compress.mjs";

export const ROUTE_BENCH_VERSION = "0.1.0";
export const ROUTE_BENCH_TOOL = "spl_agentops_route_bench";
export const SAMPLE_ROUTE_CASES = Object.freeze([
  { id: "c1", input: "2+2", expected: "4" }, { id: "c2", input: "capital of France", expected: "Paris" },
  { id: "c3", input: "water formula", expected: "H2O" }, { id: "c4", input: "5*3", expected: "15" },
]);
export const sampleRoutes = Object.freeze({
  exact: (c) => ({ "2+2": "4", "capital of France": "Paris", "water formula": "H2O", "5*3": "15" })[c.input] ?? "?",
  weak: (c) => (c.input === "2+2" ? "4" : "?"),
});

/** runRouteBench({cases, routes?|answers?}, adapters{routes}) - sync only. Never throws. */
export function runRouteBench(input = {}, adapters = {}) {
  const cases = Array.isArray(input?.cases) ? input.cases : SAMPLE_ROUTE_CASES;
  const routes = input?.routes || adapters.routes || null;
  const answers = Array.isArray(input?.answers) ? input.answers : null;
  if (!cases.length) return { ok: false, reason: "missing_cases", tool: ROUTE_BENCH_TOOL, version: ROUTE_BENCH_VERSION };
  const byRoute = new Map();
  const grade = (route, c, ans) => { const pass = String(ans ?? "").trim() === String(c.expected).trim(); const e = byRoute.get(route) || { route, k: 0, n: 0, results: [] }; e.n++; if (pass) e.k++; e.results.push({ case_id: c.id, pass }); byRoute.set(route, e); };
  try {
    if (answers) for (const a of answers) { const c = cases.find((x) => x.id === a.case_id); if (c) grade(String(a.route), c, a.answer); }
    else if (routes && typeof routes === "object") for (const [name, fn] of Object.entries(routes)) { if (typeof fn !== "function") continue; for (const c of cases) grade(name, c, fn(c)); }
    else if (!input?.cases) for (const [name, fn] of Object.entries(sampleRoutes)) for (const c of cases) grade(name, c, fn(c));
    else return { ok: false, reason: "missing_routes_or_answers", tool: ROUTE_BENCH_TOOL, version: ROUTE_BENCH_VERSION };
  } catch (e) { return { ok: false, reason: "route_threw", detail: String(e?.message || e).slice(0, 200), tool: ROUTE_BENCH_TOOL, version: ROUTE_BENCH_VERSION }; }
  if (!byRoute.size) return { ok: false, reason: "no_routes_graded", tool: ROUTE_BENCH_TOOL, version: ROUTE_BENCH_VERSION };
  const routesOut = [...byRoute.values()].map((e) => ({ ...e, rate: e.n ? e.k / e.n : 0, ci: wilson(e.k, e.n) })).sort((a, b) => b.rate - a.rate || a.route.localeCompare(b.route));
  const ties = []; for (let i = 0; i < routesOut.length; i++) for (let j = i + 1; j < routesOut.length; j++) if (isTie(routesOut[i].ci, routesOut[j].ci)) ties.push([routesOut[i].route, routesOut[j].route]);
  return { ok: true, routes: routesOut, best: routesOut[0]?.route ?? null, ties, cases: cases.length, tool: ROUTE_BENCH_TOOL, version: ROUTE_BENCH_VERSION, provenance: { label: "measured", source: "PUBLIC-STATIC fixtures; not a capability claim" }, input_digest: sha256hex(JSON.stringify(cases)), output_digest: sha256hex(JSON.stringify(routesOut.map((r) => [r.route, r.k, r.n]))) };
}
