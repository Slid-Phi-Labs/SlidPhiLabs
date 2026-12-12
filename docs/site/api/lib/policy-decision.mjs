/**
 * Policy decision 0.1.0 - per-tool/action authorization gateway.
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 *
 * decide(input, adapters) is pure and never throws: corrupt/unreadable policy
 * state denies (fail-closed). authorizeToolCall wraps a dispatch function so
 * the wrapped tool runs ONLY on decision allow; sandbox and approval hooks
 * are explicit adapter inputs (isSandbox, isApproved).
 */
import { createHash } from "node:crypto";

export const POLICY_VERSION = 1;
export const DECISIONS = Object.freeze(["allow", "deny", "awaiting_approval"]);

function isPlain(v) { return v !== null && typeof v === "object" && !Array.isArray(v); }
function text(v) { return v == null ? "" : String(v); }
function lower(v) { return text(v).trim().toLowerCase(); }
function canon(v) {
  if (v === null || v === undefined) return "null";
  if (Array.isArray(v)) return `[${v.map(canon).join(",")}]`;
  if (typeof v === "object") return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(",")}}`;
  return JSON.stringify(v) ?? "null";
}
function digest(v) { return createHash("sha256").update(canon(v), "utf8").digest("hex"); }

function hostOk(allow, host) {
  if (!host) return true;
  const rules = Array.isArray(allow) ? allow : [];
  if (!rules.length) return false;
  const h = lower(host).replace(/:\d+$/, "");
  return rules.some((r0) => {
    const r = lower(r0);
    return r === "*" || r === h || (r.startsWith(".") && h.endsWith(r)) || (r.startsWith("*.") && h.endsWith(r.slice(1)));
  });
}

/**
 * input: {subject:{agent_id,task_id,run_id,tool,action,host}, usd, warrant?|warrant_check?,
 *         tool_policies?|policy?, killed?, sandbox?, requires_approval?}
 * adapters: {now?, isApproved?(input), isKilled?(input), verifyWarrant?}
 * tool_policies: { [tool]: {actions?, hosts?, max_usd?, requires_approval?, sandbox_only?, disabled?} }
 */
export function decide(input = {}, adapters = {}) {
  try {
    const src = isPlain(input) ? input : {};
    const subjectIn = isPlain(src.subject) ? src.subject : src;
    const subject = {
      agent_id: text(subjectIn.agent_id).trim() || null,
      task_id: text(subjectIn.task_id).trim() || null,
      run_id: text(subjectIn.run_id).trim() || null,
      tool: text(subjectIn.tool).trim(),
      action: lower(subjectIn.action) || "invoke",
      host: text(subjectIn.host).trim() || null,
    };
    const at = typeof adapters.now === "function" ? adapters.now() : new Date().toISOString();
    const base = {
      v: POLICY_VERSION, at, subject,
      policy_id: text(src.policy_id) || "tool-gateway", policy_version: POLICY_VERSION,
      inputs_digest: digest({ subject, usd: src.usd ?? null }),
      caps_checked: {}, findings: [], decided_by: "system", label: "assumption",
    };
    const deny = (reason_code, extra = {}) => ({ ok: true, decision: { ...base, ...extra, decision: "deny", reason_code } });

    if (!subject.tool) return deny("missing_tool");
    if (src.killed === true || (typeof adapters.isKilled === "function" && adapters.isKilled(src))) return deny("killed");

    const policies = isPlain(src.tool_policies) ? src.tool_policies : isPlain(src.policy?.tools) ? src.policy.tools : {};
    const tp = isPlain(policies[subject.tool]) ? policies[subject.tool] : (Object.prototype.hasOwnProperty.call(policies, subject.tool) ? null : undefined);
    // Corrupt per-tool entry (present but not an object) fails closed.
    if (tp === null) return deny("corrupt_policy");
    if (tp && tp.disabled) return deny("tool_disabled");
    if (tp && Array.isArray(tp.actions) && !tp.actions.map(lower).includes(subject.action)) return deny("action_not_allowed");
    if (tp && tp.hosts !== undefined && !hostOk(tp.hosts, subject.host)) return deny("host_not_allowed");

    const sandbox = src.sandbox === true;
    if (tp && tp.sandbox_only && !sandbox) return deny("sandbox_required");
    // Sandbox hook: mutating/spend actions in sandbox never dispatch live.
    if (sandbox && ["spend", "publish"].includes(subject.action) && src.sandbox_allow_mutating !== true) {
      return { ok: true, decision: { ...base, decision: "deny", reason_code: "sandbox_mutating_blocked", caps_checked: { sandbox: true } } };
    }

    // Warrant check (adapter result, precomputed check, or plain warrant fields).
    let warrantCheck = isPlain(src.warrant_check) ? src.warrant_check : null;
    if (!warrantCheck && typeof adapters.verifyWarrant === "function") {
      warrantCheck = adapters.verifyWarrant(src);
      if (!isPlain(warrantCheck)) return deny("warrant_unverifiable");
    }
    if (warrantCheck && warrantCheck.ok === false) return deny(text(warrantCheck.reason) || "warrant_denied");
    const warrant = isPlain(warrantCheck?.warrant) ? warrantCheck.warrant : isPlain(src.warrant) ? src.warrant : null;
    if (warrant) {
      if (Array.isArray(warrant.actions) && !warrant.actions.map(lower).includes(subject.action)) return deny("action_not_allowed");
      if (subject.host && Array.isArray(warrant.allow_hosts) && !hostOk(warrant.allow_hosts, subject.host)) return deny("host_not_allowed");
    }
    if (src.require_warrant === true && !warrant && !warrantCheck) return deny("missing_warrant");

    const usd = src.usd == null ? null : Number(src.usd);
    if (usd !== null) {
      if (!Number.isFinite(usd) || usd < 0) return deny("bad_usd");
      const cap = tp && tp.max_usd != null ? Number(tp.max_usd) : warrant ? Number(warrant.remaining_usd) : null;
      if (cap !== null && Number.isFinite(cap)) {
        base.caps_checked = { usd, cap_usd: cap };
        if (usd > cap + 1e-9) return deny("usd_exhausted", { caps_checked: base.caps_checked });
      }
    }

    const needsApproval = src.requires_approval === true || (tp && tp.requires_approval === true)
      || (Array.isArray(src.approval_tools) && src.approval_tools.includes(subject.tool));
    if (needsApproval) {
      let approved = src.approved === true;
      if (!approved && typeof adapters.isApproved === "function") approved = adapters.isApproved(src) === true;
      if (!approved) return { ok: true, decision: { ...base, decision: "awaiting_approval", reason_code: "approval_required" } };
      base.decided_by = "owner";
    }
    return { ok: true, decision: { ...base, decision: "allow", reason_code: "allowed" } };
  } catch {
    return { ok: true, decision: { v: POLICY_VERSION, decision: "deny", reason_code: "policy_error", label: "assumption" } };
  }
}

/** Run dispatchFn only on allow. Deny/awaiting return the decision; dispatch is provably downstream. */
export async function authorizeToolCall(input = {}, adapters = {}, dispatchFn) {
  const { decision } = decide(input, adapters);
  if (decision.decision !== "allow") return { ok: false, reason: decision.reason_code, decision, dispatched: false };
  if (typeof dispatchFn !== "function") return { ok: false, reason: "missing_dispatch", decision, dispatched: false };
  const result = await dispatchFn(input);
  return { ok: true, decision, dispatched: true, result };
}
