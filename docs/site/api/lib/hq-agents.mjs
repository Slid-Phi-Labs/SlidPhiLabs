/**
 * HQ agents 0.1.0 — AgentHQ agent registry (WS6 control tower).
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 *
 * Record: { agent_id, hq_slug, version, risk_tier, tools[], endpoint,
 * benchhaus_score, score_provenance, owner, budget_cents, eval_status,
 * status, last_seen, registered_at }. Unknown benchhaus score stays the
 * prior 50 (never perfect). Risk tiers [assumption, owner to ratify]:
 * observe|assist|act|spend. JSONL append behind an injectable fs adapter
 * (persisted-registry pattern); in-memory when no path is given.
 * Envelopes { ok:true,... } / { ok:false, reason }; never throws.
 */
import { appendFileSync, readFileSync } from "node:fs";

export const HQ_AGENTS_VERSION = "0.1.0";
export const RISK_TIERS = Object.freeze(["observe", "assist", "act", "spend"]);
export const EVAL_STATUSES = Object.freeze(["unknown", "pending", "passed", "failed"]);
export const AGENT_STATUSES = Object.freeze(["active", "paused", "killed", "revoked"]);
export const UNKNOWN_SCORE = 50;

const text = (v) => (v == null ? "" : String(v).trim());
const fail = (reason) => ({ ok: false, reason });
const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

function defaultFs() {
  return {
    readFile: (p) => readFileSync(p, "utf8"),
    appendFile: (p, s) => appendFileSync(p, s, "utf8"),
  };
}

export function cleanAgent(input, nowIso) {
  if (!isObj(input)) return null;
  const agent_id = text(input.agent_id);
  const hq_slug = text(input.hq_slug);
  if (!agent_id || !hq_slug) return null;
  const risk_tier = text(input.risk_tier) || "observe";
  if (!RISK_TIERS.includes(risk_tier)) return null;
  const eval_status = text(input.eval_status) || "unknown";
  if (!EVAL_STATUSES.includes(eval_status)) return null;
  const status = text(input.status) || "active";
  if (!AGENT_STATUSES.includes(status)) return null;
  const score = Number(input.benchhaus_score);
  const budget = Number(input.budget_cents);
  return {
    agent_id,
    hq_slug,
    version: text(input.version) || "0.1.0",
    risk_tier,
    tools: Array.isArray(input.tools) ? input.tools.map(text).filter(Boolean).slice(0, 64) : [],
    endpoint: text(input.endpoint),
    benchhaus_score: Number.isFinite(score) ? Math.min(100, Math.max(0, score)) : UNKNOWN_SCORE,
    score_provenance: text(input.score_provenance) || (Number.isFinite(score) ? "measured" : "prior"),
    owner: text(input.owner),
    budget_cents: Number.isSafeInteger(budget) && budget >= 0 ? budget : 0,
    eval_status,
    status,
    last_seen: text(input.last_seen) || nowIso,
    registered_at: text(input.registered_at) || nowIso,
  };
}

export function createAgentRegistry(opts = {}) {
  const path = text(opts.path);
  const fs = opts.fs || (path ? defaultFs() : null);
  const now = typeof opts.now === "function" ? opts.now : () => new Date().toISOString();
  const index = new Map(); // agent_id -> record (latest wins)

  function append(rec) {
    if (!path || !fs) return { ok: true };
    try { fs.appendFile(path, JSON.stringify(rec) + "\n"); return { ok: true }; }
    catch { return fail("write_error"); }
  }

  function load() {
    if (!path || !fs) return { ok: true, loaded: index.size };
    let raw;
    try { raw = fs.readFile(path); } catch (err) {
      if (err && (err.code === "ENOENT" || /no such file/i.test(String(err.message)))) { index.clear(); return { ok: true, loaded: 0 }; }
      return fail("read_error");
    }
    const staged = new Map();
    for (const line of String(raw).split("\n")) {
      const t = line.trim(); if (!t) continue;
      let clean = null;
      try { clean = cleanAgent(JSON.parse(t), now()); } catch { return fail("corrupt_entry"); }
      if (!clean) return fail("corrupt_entry"); // staged: live index untouched
      staged.set(clean.agent_id, clean);
    }
    index.clear();
    for (const [k, v] of staged) index.set(k, v);
    return { ok: true, loaded: index.size };
  }

  return {
    path: path || null, load, reload: load,
    register(input) {
      const clean = cleanAgent(input, now());
      if (!clean) return fail("bad_agent");
      const prev = index.get(clean.agent_id);
      index.set(clean.agent_id, clean);
      const w = append(clean);
      if (!w.ok) { if (prev) index.set(clean.agent_id, prev); else index.delete(clean.agent_id); return w; }
      return { ok: true, agent: { ...clean, tools: [...clean.tools] } };
    },
    get(agent_id) {
      const hit = index.get(text(agent_id));
      return hit ? { ok: true, agent: { ...hit, tools: [...hit.tools] } } : fail("unknown_agent");
    },
    list(filter = {}) {
      const slug = text(filter.hq_slug);
      return [...index.values()]
        .filter((a) => !slug || a.hq_slug === slug)
        .map((a) => ({ ...a, tools: [...a.tools] }))
        .sort((a, b) => a.agent_id.localeCompare(b.agent_id));
    },
    setTier(agent_id, risk_tier) {
      const hit = index.get(text(agent_id));
      if (!hit) return fail("unknown_agent");
      if (!RISK_TIERS.includes(text(risk_tier))) return fail("bad_tier");
      return this.register({ ...hit, risk_tier: text(risk_tier), last_seen: now() });
    },
    setStatus(agent_id, status) {
      const hit = index.get(text(agent_id));
      if (!hit) return fail("unknown_agent");
      if (!AGENT_STATUSES.includes(text(status))) return fail("bad_status");
      return this.register({ ...hit, status: text(status), last_seen: now() });
    },
    /** Kill = status killed; revoke = status revoked (terminal intent). */
    kill(agent_id) { return this.setStatus(agent_id, "killed"); },
    revoke(agent_id) { return this.setStatus(agent_id, "revoked"); },
    revive(agent_id) {
      const hit = index.get(text(agent_id));
      if (!hit) return fail("unknown_agent");
      if (hit.status === "revoked") return fail("revoked_terminal");
      return this.setStatus(agent_id, "active");
    },
    size() { return index.size; },
  };
}
