import { createHash, randomUUID } from "node:crypto";
import { silentErrors } from "../../../cuni/silent-rules.mjs";

/**
 * @slidphi/cuni-api — package surface for the CuNi silent-error rules.
 * Implementation lives in lab-board/cuni/silent-rules.mjs, shared with the
 * site lab and the SDK. This module re-exports those rules unchanged and
 * adds {@link scanSource}: the same scan wrapped in a source-free receipt
 * so callers can log *that* a scan happened without logging the source.
 *
 * Contract: `silentErrors(source)` coerces nullish input to empty text and
 * always returns an array of findings (possibly empty). Findings are
 * advisory lint signals, not proofs — callers decide whether a rule gates
 * their pipeline. Both functions are pure: no I/O, no state, safe to
 * re-run after any caller-side failure.
 *
 * @typedef {Object} SilentFinding
 * @property {string} rule Rule id: `money-float`, `time-local`, or
 * `crypto-float`.
 * @property {string} detail Human-readable explanation of the finding.
 *
 * @typedef {Object} ScanReceipt
 * @property {string} correlation_id Caller-supplied or generated id.
 * @property {string} fn Always `silentErrors` for scan receipts.
 * @property {boolean} ok Always true; scan failures are findings, not throws.
 * @property {number} duration_ms Wall time for the scan.
 * @property {string} source_sha256 Hex SHA-256 of the scanned text. The
 * source itself is never copied into a receipt.
 * @property {number} finding_count Number of findings returned.
 */

export { silentErrors };

/**
 * Scan source text and return findings plus an observability receipt.
 *
 * @param {unknown} source Source text; nullish values scan as empty.
 * @param {Object} [options]
 * @param {string} [options.correlation_id] Id stamped on the receipt.
 * @param {(receipt: ScanReceipt) => void} [options.onReceipt] Optional sink.
 * @returns {{ findings: SilentFinding[], receipt: ScanReceipt }}
 */
export function scanSource(source, options = {}) {
  const opts = options ?? {};
  const text = String(source || "");
  const started = performance.now();
  const findings = silentErrors(text);
  const receipt = {
    correlation_id: opts.correlation_id || randomUUID(),
    fn: "silentErrors",
    ok: true,
    duration_ms: Math.round((performance.now() - started) * 1000) / 1000,
    source_sha256: createHash("sha256").update(text).digest("hex"),
    finding_count: findings.length,
  };
  if (typeof opts.onReceipt === "function") opts.onReceipt(receipt);
  return { findings, receipt };
}
