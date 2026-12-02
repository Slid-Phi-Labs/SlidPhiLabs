/**
 * CacheLint 0.1.0 - audit a context for wasted repeated chunks.
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 * Deterministic/offline. No public route (would bypass the suite meter);
 * callable as a library or via agent-ops.mjs CLI. Live provider-cache
 * telemetry is NOT integrated (see agent-ops.README.md unresolved).
 */
import { chunkText, normalizeChunk, estimateTokens, sha256hex, DEFAULT_MAX_CHUNK_TOKENS } from "./context-compress.mjs";

export const CACHE_LINT_VERSION = "0.1.0";
export const CACHE_LINT_TOOL = "spl_agentops_cache_lint";
export const SAMPLE_CACHE_LINT = Object.freeze({
  text: "Alpha beta gamma delta epsilon zeta.\n\nAlpha beta gamma delta epsilon zeta.\n\nQuantum error correction stabilizes qubits reliably.",
});

function envelope(input, output, label = "measured") {
  return { tool: CACHE_LINT_TOOL, version: CACHE_LINT_VERSION, provenance: { label, source: "cache-lint.mjs" }, input_digest: sha256hex(JSON.stringify(input ?? "")), output_digest: sha256hex(JSON.stringify(output ?? "")) };
}

export const CACHE_LINT_RULES = Object.freeze([
  { id: "exact_dup", severity: "warn" },
  { id: "oversize_chunk", severity: "info" },
  { id: "empty_chunk", severity: "info" },
]);

/** lintContext({text}|{chunks:[string|{text}]}, {maxTokens}) -> findings. Never throws. */
export function lintContext(input = {}, adapters = {}) {
  const maxTokens = Math.max(1, Math.floor(Number(input?.maxTokens ?? adapters.maxTokens)) || DEFAULT_MAX_CHUNK_TOKENS);
  let chunks;
  if (Array.isArray(input?.chunks)) chunks = input.chunks.map((c, i) => ({ i, text: String(c?.text ?? c ?? ""), tokens: estimateTokens(c?.text ?? c ?? "") }));
  else if (typeof input?.text === "string" && input.text.trim()) chunks = chunkText(input.text, { maxTokens });
  else return { ok: false, reason: "missing_text_or_chunks", ...envelope(input, null, "assumption") };
  const findings = [];
  const seen = new Map();
  let est_tokens_saved = 0;
  for (const c of chunks) {
    const norm = normalizeChunk(c.text);
    if (!norm) { findings.push({ id: `empty_${c.i}`, rule_id: "empty_chunk", severity: "info", chunk: c.i, subject_digest: sha256hex(c.text) }); continue; }
    if (seen.has(norm)) { findings.push({ id: `dup_${c.i}`, rule_id: "exact_dup", severity: "warn", chunk: c.i, dup_of: seen.get(norm), est_tokens_saved: c.tokens, subject_digest: sha256hex(norm) }); est_tokens_saved += c.tokens; }
    else seen.set(norm, c.i);
    if (c.tokens > maxTokens) findings.push({ id: `oversize_${c.i}`, rule_id: "oversize_chunk", severity: "info", chunk: c.i, tokens: c.tokens, maxTokens, subject_digest: sha256hex(norm) });
  }
  const out = { ok: true, findings, chunks: chunks.length, est_tokens_saved, in_tokens: chunks.reduce((a, c) => a + c.tokens, 0) };
  return { ...out, ...envelope(input, out) };
}
export const runCacheLint = lintContext;
