/**
 * FoldAPI 0.1.0 - validated facade over context-compress fold mode.
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 * NOT a public HTTP route (context-compress route prohibition): library /
 * agent-ops CLI only; hosted exposure stays on the metered dispatch path.
 */
import { compressContext, verifyCompression, parseFoldBudget, FOLD_MODE, sha256hex } from "./context-compress.mjs";

export const FOLD_API_VERSION = "0.1.0";
export const FOLD_API_TOOL = "spl_agentops_fold";
export const SAMPLE_FOLD = Object.freeze({
  query: "quantum error correction qubits",
  text: "Quantum error correction protects qubits from decoherence using stabilizer codes. Surface codes need many physical qubits per logical qubit. Classical relays forward packets between networks without interpreting payloads. Error correction thresholds determine whether scaling qubits helps.",
  budget: 40,
});

/** foldContext({text, query, budget|foldBudget}) -> verified subset fold. Never throws. */
export function foldContext(input = {}, _adapters = {}) {
  const src = input && typeof input === "object" && (input.text || input.query) ? input : SAMPLE_FOLD;
  if (!String(src.text || "").trim()) return { ok: false, reason: "missing_text", tool: FOLD_API_TOOL, version: FOLD_API_VERSION };
  if (!String(src.query || "").trim()) return { ok: false, reason: "missing_query", tool: FOLD_API_TOOL, version: FOLD_API_VERSION };
  const foldBudget = parseFoldBudget(src.budget ?? src.foldBudget);
  const r = compressContext({ text: src.text, query: src.query, mode: FOLD_MODE, foldBudget });
  if (!r.ok || r.refused) return { ok: false, reason: r.refused ? "refused_irrelevant" : "fold_failed", refused: !!r.refused, tool: FOLD_API_TOOL, version: FOLD_API_VERSION, provenance: { label: "measured", source: "context-compress fold" }, input_digest: sha256hex(src.text) };
  const v = verifyCompression({ input: src.text, output: r.output, query: src.query });
  if (!v || v.ok !== true) return { ok: false, reason: "subset_proof_failed", verify: v ?? null, tool: FOLD_API_TOOL, version: FOLD_API_VERSION };
  return { ok: true, output: r.output, mode: FOLD_MODE, foldBudget, inTokens: r.inTokens, outTokens: r.outTokens, ratio: r.ratio, verified: true, tool: FOLD_API_TOOL, version: FOLD_API_VERSION, provenance: { label: "measured", source: "context-compress fold + verifyCompression" }, input_digest: sha256hex(src.text), output_digest: r.digest };
}
export const runFold = foldContext;
