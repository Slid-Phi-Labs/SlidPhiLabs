/**
 * Outcome ledger 0.1.0 — append-only OutcomeReceipt journal.
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 *
 * Store-failure contract: a failed append returns a VISIBLE envelope
 * { ok:false, error:"store_write_failed"|"corrupt_store", display:"..." }
 * and never pretends the receipt was saved. Corrupt JSONL on read fails
 * closed and is never overwritten. Default store is in-memory; a JSONL
 * file store is available behind adapters.
 */
import fs from "node:fs";
import path from "node:path";
import { createHash, randomBytes } from "node:crypto";

export const OUTCOME_LEDGER_VERSION = 1;
export const VERDICTS = Object.freeze(["pass", "fail", "refused", "error"]);
export const STORE_WRITE_FAILED = "store_write_failed";

function isPlain(v) { return v !== null && typeof v === "object" && !Array.isArray(v); }
function text(v) { return v == null ? "" : String(v); }
function canon(v) {
  if (v === null || v === undefined) return "null";
  if (Array.isArray(v)) return `[${v.map(canon).join(",")}]`;
  if (typeof v === "object") return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(",")}}`;
  return JSON.stringify(v) ?? "null";
}
export function digestValue(v) {
  if (/^[0-9a-fA-F]{64}$/.test(text(v))) return text(v).toLowerCase();
  return createHash("sha256").update(typeof v === "string" ? v : canon(v), "utf8").digest("hex");
}
export function storeErrorEnvelope(error, detail) {
  return {
    ok: false, error,
    display: `Outcome ledger write failed (${error}). The receipt was NOT saved; retry or file it later.${detail ? ` Detail: ${text(detail).slice(0, 200)}` : ""}`,
  };
}

export function createMemoryOutcomeStore() {
  const rows = [];
  return {
    rows,
    append(row) { rows.push(JSON.parse(JSON.stringify(row))); return { ok: true }; },
    list() { return { ok: true, rows: JSON.parse(JSON.stringify(rows)) }; },
  };
}

export function createFileOutcomeStore(filePath, fsImpl = fs) {
  return {
    path: filePath,
    append(row) {
      try {
        const dir = path.dirname(filePath);
        if (dir && dir !== ".") fsImpl.mkdirSync(dir, { recursive: true });
        fsImpl.appendFileSync(filePath, JSON.stringify(row) + "\n", "utf8");
        return { ok: true };
      } catch (e) { return storeErrorEnvelope(STORE_WRITE_FAILED, e?.message || e); }
    },
    list() {
      let raw;
      try { raw = fsImpl.readFileSync(filePath, "utf8"); }
      catch (e) {
        if (e && (e.code === "ENOENT" || /no such file/i.test(text(e.message || e)))) return { ok: true, rows: [] };
        return { ok: false, error: "corrupt_store", display: "Outcome ledger is unreadable; no receipts were loaded and the file was not overwritten." };
      }
      const rows = [];
      for (const line of text(raw).split("\n")) {
        if (!line.trim()) continue;
        try { rows.push(JSON.parse(line)); }
        catch { return { ok: false, error: "corrupt_store", display: "Outcome ledger contains a corrupt line; no receipts were loaded and the file was not overwritten." }; }
      }
      return { ok: true, rows };
    },
  };
}

export function validateOutcomeReceipt(input = {}) {
  const src = isPlain(input) ? input : {};
  if (!text(src.stage).trim()) return { ok: false, reason: "missing_stage" };
  if (!text(src.tool).trim()) return { ok: false, reason: "missing_tool" };
  if (!text(src.task_id).trim()) return { ok: false, reason: "missing_task_id" };
  // Unknown verdict never defaults to pass.
  const verdict = VERDICTS.includes(src.verdict) ? src.verdict : (src.ok === true ? "pass" : "error");
  return { ok: true, verdict };
}

export function createOutcomeLedger(adapters = {}) {
  const store = adapters.store
    || (adapters.path ? createFileOutcomeStore(adapters.path, adapters.fs || fs) : createMemoryOutcomeStore());
  const now = typeof adapters.now === "function" ? adapters.now : () => new Date().toISOString();

  function append(input = {}) {
    const v = validateOutcomeReceipt(input);
    if (!v.ok) return v;
    const src = input;
    const output_digest = digestValue(src.output_digest ?? src.output ?? src.sha256 ?? src.result_sha256 ?? "");
    const receipt = {
      v: OUTCOME_LEDGER_VERSION,
      id: text(src.id).trim() || `out_${randomBytes(8).toString("hex")}`,
      stage: text(src.stage), ok: v.verdict === "pass", tool: text(src.tool),
      toolVersion: text(src.toolVersion || src.tool_version) || "0.1.0",
      task_id: text(src.task_id), run_id: text(src.run_id) || null,
      agent_id: text(src.agent_id) || null, at: text(src.at) || now(),
      input_digest: digestValue(src.input_digest ?? src.input ?? src.request_sha256 ?? ""),
      output_digest, sha256: output_digest,
      verdict: v.verdict, metrics: isPlain(src.metrics) ? src.metrics : {},
      evidence_ids: (Array.isArray(src.evidence_ids) ? src.evidence_ids : []).map((e) => text(e).slice(0, 64)).slice(0, 16),
      parent_receipt: text(src.parent_receipt) || null,
      actor: text(src.actor) || null, label: "measured",
    };
    let w;
    try { w = store.append(receipt); } catch (e) { return storeErrorEnvelope(STORE_WRITE_FAILED, e?.message || e); }
    if (!w || w.ok === false) return (w && w.error) ? w : storeErrorEnvelope(STORE_WRITE_FAILED, w?.reason);
    return { ok: true, receipt, saved: true };
  }

  function list(filter = {}) {
    let r;
    try { r = store.list(); } catch (e) { return storeErrorEnvelope("corrupt_store", e?.message || e); }
    if (!r || r.ok === false) return r || storeErrorEnvelope("corrupt_store");
    let rows = r.rows || [];
    if (filter.task_id) rows = rows.filter((x) => x.task_id === filter.task_id);
    if (filter.agent_id) rows = rows.filter((x) => x.agent_id === filter.agent_id);
    if (filter.verdict) rows = rows.filter((x) => x.verdict === filter.verdict);
    return { ok: true, receipts: rows };
  }

  function get(id) {
    const r = list();
    if (!r.ok) return r;
    const found = r.receipts.find((x) => x.id === id);
    return found ? { ok: true, receipt: found } : { ok: false, reason: "unknown_receipt" };
  }
  return { append, list, get, store };
}

/** Default ledger (in-memory) for callers that inject nothing. */
export const defaultOutcomeLedger = createOutcomeLedger();
