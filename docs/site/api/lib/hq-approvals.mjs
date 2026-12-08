/**
 * HQ approvals 0.1.0 - approval + incident queues (WS6 control tower).
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 *
 * Approval: { id, run_id, agent_id, verdict, findings[], expires_at,
 * decided_by, decision, created_at, decided_at }. Expired or undecided
 * approvals never authorize execution (fail-closed). Incident:
 * { id, agent_id, run_id, severity, summary, status, created_at,
 * resolved_at, resolved_by }. In-memory core with optional JSONL append
 * via injectable fs (one line per state change, latest wins on load).
 * Envelopes; never throws.
 */
import { appendFileSync, readFileSync } from "node:fs";

export const HQ_APPROVALS_VERSION = "0.1.0";
export const SEVERITIES = Object.freeze(["low", "medium", "high", "critical"]);

const text = (v) => (v == null ? "" : String(v).trim());
const fail = (reason) => ({ ok: false, reason });
const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

function defaultFs() {
  return {
    readFile: (p) => readFileSync(p, "utf8"),
    appendFile: (p, s) => appendFileSync(p, s, "utf8"),
  };
}

export function createApprovalQueue(opts = {}) {
  const path = text(opts.path);
  const fs = opts.fs || (path ? defaultFs() : null);
  const now = typeof opts.now === "function" ? opts.now : () => new Date().toISOString();
  const approvals = new Map();
  const incidents = new Map();
  let seq = 0;

  function append(kind, rec) {
    if (!path || !fs) return { ok: true };
    try { fs.appendFile(path, JSON.stringify({ kind, ...rec }) + "\n"); return { ok: true }; }
    catch { return fail("write_error"); }
  }

  function load() {
    if (!path || !fs) return { ok: true, loaded: approvals.size + incidents.size };
    let raw;
    try { raw = fs.readFile(path); } catch (err) {
      if (err && (err.code === "ENOENT" || /no such file/i.test(String(err.message)))) {
        approvals.clear(); incidents.clear(); return { ok: true, loaded: 0 };
      }
      return fail("read_error");
    }
    const stagedA = new Map(); const stagedI = new Map();
    for (const line of String(raw).split("\n")) {
      const t = line.trim(); if (!t) continue;
      let row; try { row = JSON.parse(t); } catch { return fail("corrupt_entry"); }
      if (!isObj(row) || !text(row.id)) return fail("corrupt_entry");
      if (row.kind === "incident") stagedI.set(row.id, row); else stagedA.set(row.id, row);
    }
    approvals.clear(); incidents.clear();
    for (const [k, v] of stagedA) approvals.set(k, v);
    for (const [k, v] of stagedI) incidents.set(k, v);
    return { ok: true, loaded: approvals.size + incidents.size };
  }

  function enqueue(input = {}) {
    if (!isObj(input)) return fail("bad_approval");
    const run_id = text(input.run_id);
    if (!run_id) return fail("bad_approval");
    seq += 1;
    const rec = {
      id: text(input.id) || `appr_${String(seq).padStart(4, "0")}`,
      run_id,
      agent_id: text(input.agent_id),
      verdict: text(input.verdict) || "review",
      findings: Array.isArray(input.findings) ? input.findings.slice(0, 32) : [],
      expires_at: text(input.expires_at),
      decided_by: "",
      decision: "pending",
      created_at: now(),
      decided_at: "",
    };
    if (approvals.has(rec.id)) return fail("duplicate_approval");
    approvals.set(rec.id, rec);
    const w = append("approval", rec);
    if (!w.ok) { approvals.delete(rec.id); return w; }
    return { ok: true, approval: { ...rec } };
  }

  function decide(id, decision, decidedBy) {
    const rec = approvals.get(text(id));
    if (!rec) return fail("unknown_approval");
    if (rec.decision !== "pending") return fail("already_decided");
    if (decision !== "approved" && decision !== "rejected") return fail("bad_decision");
    // Fail-closed: an expired approval cannot be approved after the fact.
    if (rec.expires_at && Date.parse(rec.expires_at) <= Date.parse(now())) {
      return fail("approval_expired");
    }
    rec.decision = decision;
    rec.decided_by = text(decidedBy) || "owner";
    rec.decided_at = now();
    const w = append("approval", rec);
    if (!w.ok) return w;
    return { ok: true, approval: { ...rec } };
  }

  /** True only for an approved, unexpired approval for this run. */
  function isApproved(run_id) {
    for (const rec of approvals.values()) {
      if (rec.run_id !== text(run_id) || rec.decision !== "approved") continue;
      if (rec.expires_at && Date.parse(rec.expires_at) <= Date.parse(now())) continue;
      return true;
    }
    return false;
  }

  function openIncident(input = {}) {
    if (!isObj(input)) return fail("bad_incident");
    const severity = text(input.severity) || "medium";
    if (!SEVERITIES.includes(severity)) return fail("bad_severity");
    seq += 1;
    const rec = {
      id: text(input.id) || `inc_${String(seq).padStart(4, "0")}`,
      agent_id: text(input.agent_id),
      run_id: text(input.run_id),
      severity,
      summary: text(input.summary).slice(0, 500),
      status: "open",
      created_at: now(),
      resolved_at: "",
      resolved_by: "",
    };
    if (incidents.has(rec.id)) return fail("duplicate_incident");
    incidents.set(rec.id, rec);
    const w = append("incident", rec);
    if (!w.ok) { incidents.delete(rec.id); return w; }
    return { ok: true, incident: { ...rec } };
  }

  function resolveIncident(id, resolvedBy) {
    const rec = incidents.get(text(id));
    if (!rec) return fail("unknown_incident");
    if (rec.status !== "open") return fail("already_resolved");
    rec.status = "resolved";
    rec.resolved_at = now();
    rec.resolved_by = text(resolvedBy) || "owner";
    const w = append("incident", rec);
    if (!w.ok) return w;
    return { ok: true, incident: { ...rec } };
  }

  return {
    path: path || null, load, reload: load, enqueue, decide, isApproved,
    approve: (id, by) => decide(id, "approved", by),
    reject: (id, by) => decide(id, "rejected", by),
    listApprovals: () => [...approvals.values()].map((r) => ({ ...r })),
    openIncident, resolveIncident,
    listIncidents: (onlyOpen = false) =>
      [...incidents.values()].filter((r) => !onlyOpen || r.status === "open").map((r) => ({ ...r })),
  };
}
