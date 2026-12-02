/**
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 * AgentHQ (/hq/[name]): $29.99/mo hosted dashboard. Creation is Stripe-gated;
 * the name becomes the owner's link `/hq/<slug>` with settings + psi control.
 *
 * Actions (query `action`, JSON body for writes):
 *   POST ?action=create    { name, email } -> { ok, url, sessionId }
 *   POST ?action=activate  { session_id }  -> { ok, slug, managementToken, url }
 *   GET  ?action=status&name=               -> { ok, exists, active }
 *   GET  ?action=settings&name= (+Bearer)   -> { ok, settings }
 *   PATCH?action=settings { name, settings } (+Bearer) -> { ok, settings }
 *   GET  ?action=coord_history&name= (+Bearer) -> { ok, messages }
 *   GET  ?action=coord_peers&name= (+Bearer)   -> { ok, peers }
 *   POST ?action=coord_post { name, text, from?, role? } (+Bearer) -> { ok, message }
 *
 * No database: one JSON record per HQ under AUTH_DIR/hq/<slug>.json.
 * Coord room: AUTH_DIR/hq/<slug>.coord.jsonl (append-only).
 * Money moves only through Stripe Checkout; activation verifies the session
 * server-side before the record is created. Fail closed everywhere.
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validateSlug } from "./lib/hq-slug.mjs";
import {
  appendCoord,
  buildMessage,
  listCoordPeers,
  readCoordHistory,
} from "./lib/hq-coord.mjs";
import { createAgentRegistry, RISK_TIERS } from "./lib/hq-agents.mjs";
import { createApprovalQueue } from "./lib/hq-approvals.mjs";
import { checkKill } from "./lib/hq-kill.mjs";
import { createRunManager, createFileStore } from "./lib/async-runs.mjs";
import { createRunExecutor } from "./lib/run-executor.mjs";
import { detectLoops } from "./lib/loop-breaker.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const HQ_PRICE_CENTS = 2999;
const HQ_INTERVAL = "month";
const HQ_LOOKUP_KEY = "spl_hq_month";

const EMAIL_RE = /^\S+@\S+\.\S+$/;
const TOKEN_RE = /^[0-9a-f]{64}$/;

function dataDir() {
  const base =
    process.env.HQ_STORE_DIR || process.env.AUTH_DIR || "/data";
  return path.join(base, "hq");
}

function recordPath(slug) {
  return path.join(dataDir(), `${slug}.json`);
}

function readRecord(slug) {
  try {
    return JSON.parse(fs.readFileSync(recordPath(slug), "utf-8"));
  } catch {
    return null;
  }
}

function writeRecord(slug, rec) {
  fs.mkdirSync(dataDir(), { recursive: true });
  const tmp = path.join(dataDir(), `${slug}.json.tmp`);
  fs.writeFileSync(tmp, JSON.stringify(rec, null, 2) + "\n", "utf-8");
  fs.renameSync(tmp, recordPath(slug));
}

/** True if any HQ record already consumed this Checkout session id. */
export function sessionAlreadyUsed(sessionId) {
  const id = String(sessionId || "");
  if (!id) return false;
  let files = [];
  try {
    files = fs.readdirSync(dataDir());
  } catch {
    return false;
  }
  for (const name of files) {
    if (!name.endsWith(".json")) continue;
    try {
      const rec = JSON.parse(fs.readFileSync(path.join(dataDir(), name), "utf-8"));
      if (rec && rec.stripeSession === id) return true;
    } catch {
      /* skip corrupt */
    }
  }
  return false;
}

/** Stripe price id for AgentHQ from stripe-prices.json (test/live by env). */
export function lookupHqPriceId() {
  try {
    const raw = JSON.parse(
      fs.readFileSync(path.join(__dirname, "lib", "stripe-prices.json"), "utf-8")
    );
    const section = process.env.STRIPE_MODE === "live" ? raw.live : raw.test;
    const entry = section && section["hq-month"];
    const id = entry && entry.price;
    if (typeof id === "string" && id.startsWith("price_")) return id;
    if (entry && entry.lookup_key === HQ_LOOKUP_KEY && id) return id;
    return null;
  } catch {
    return null;
  }
}

/** Pure builder: subscription checkout params for an HQ claim. Tested. */
export function buildHqCheckoutParams({ origin, slug, email, priceId }) {
  const params = new URLSearchParams();
  params.set("mode", "subscription");
  params.set(
    "success_url",
    `${origin}/hq/${slug}?paid=1&session_id={CHECKOUT_SESSION_ID}`
  );
  params.set("cancel_url", `${origin}/hq/${slug}?cancel=1`);
  params.set("line_items[0][quantity]", "1");
  if (priceId) {
    params.set("line_items[0][price]", priceId);
  } else {
    params.set("line_items[0][price_data][currency]", "usd");
    params.set("line_items[0][price_data][unit_amount]", String(HQ_PRICE_CENTS));
    params.set("line_items[0][price_data][recurring][interval]", HQ_INTERVAL);
    params.set("line_items[0][price_data][product_data][name]", "AgentHQ");
    params.set(
      "line_items[0][price_data][product_data][description]",
      "AgentHQ hosted dashboard — $29.99/mo, cancel anytime"
    );
  }
  // Stripe retired payment_method_types on Checkout Sessions; Dashboard defaults apply.
  params.set("metadata[sku]", "hq");
  params.set("metadata[slug]", slug);
  if (email) params.set("customer_email", email);
  params.set("allow_promotion_codes", "true");
  return params;
}

function stripeKey() {
  return process.env.STRIPE_SECRET_KEY || process.env.STRIPE_RESTRICTED_KEY || "";
}

async function stripeFetch(pathname, params, method = "POST") {
  const key = stripeKey();
  if (!key) return { ok: false, reason: "no_key" };
  const url = `https://api.stripe.com/v1${pathname}${
    method === "GET" ? `?${params.toString()}` : ""
  }`;
  const r = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: method === "GET" ? undefined : params.toString(),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) return { ok: false, reason: data?.error?.message || `Stripe ${r.status}` };
  return { ok: true, data };
}

export async function createCheckoutSession({ origin, slug, email }) {
  const priceId = lookupHqPriceId();
  const params = buildHqCheckoutParams({ origin, slug, email, priceId });
  const r = await stripeFetch("/checkout/sessions", params);
  if (!r.ok) return r;
  return { ok: true, url: r.data.url, sessionId: r.data.id };
}

export async function retrieveCheckoutSession(sessionId) {
  if (!/^cs_[A-Za-z0-9]+$/.test(String(sessionId || ""))) {
    return { ok: false, reason: "bad_session_id" };
  }
  const r = await stripeFetch(`/checkout/sessions/${sessionId}`, new URLSearchParams(), "GET");
  if (!r.ok) return r;
  const paid = r.data.payment_status === "paid";
  return {
    ok: paid,
    reason: paid ? undefined : "not_paid",
    metadata: r.data.metadata || {},
    email: r.data.customer_email || "",
  };
}

/** Validate a settings patch. Unknown keys rejected. */
export function validateSettings(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, reason: "bad_settings" };
  }
  const allowed = [
    "displayName",
    "alertEmail",
    "dailyCapCents",
    "webhookUrl",
    "psiEnabled",
    "killAll",
  ];
  for (const k of Object.keys(input)) {
    if (!allowed.includes(k)) return { ok: false, reason: "unknown_key" };
  }
  const out = {};
  if (input.displayName !== undefined) {
    const v = String(input.displayName).slice(0, 60);
    if (!v.trim()) return { ok: false, reason: "bad_display_name" };
    out.displayName = v;
  }
  if (input.alertEmail !== undefined) {
    const v = String(input.alertEmail).trim();
    if (v && !EMAIL_RE.test(v)) return { ok: false, reason: "bad_email" };
    out.alertEmail = v;
  }
  if (input.dailyCapCents !== undefined) {
    const v = Number(input.dailyCapCents);
    if (!Number.isInteger(v) || v < 0 || v > 1000000) {
      return { ok: false, reason: "bad_cap" };
    }
    out.dailyCapCents = v;
  }
  if (input.webhookUrl !== undefined) {
    const v = String(input.webhookUrl).trim();
    if (v && !/^https:\/\/\S+$/.test(v)) return { ok: false, reason: "bad_url" };
    out.webhookUrl = v;
  }
  if (input.psiEnabled !== undefined) {
    if (typeof input.psiEnabled !== "boolean") {
      return { ok: false, reason: "bad_psi" };
    }
    out.psiEnabled = input.psiEnabled;
  }
  if (input.killAll !== undefined) {
    if (typeof input.killAll !== "boolean") {
      return { ok: false, reason: "bad_kill_all" };
    }
    out.killAll = input.killAll;
  }
  return { ok: true, settings: out };
}

function bearerToken(req) {
  const h = (req && req.headers) || {};
  const auth = String(h.authorization || h.Authorization || "");
  const m = /^Bearer\s+([0-9a-f]{64})\s*$/i.exec(auth);
  return m ? m[1].toLowerCase() : "";
}

function checkOwner(req, rec) {
  const tok = bearerToken(req);
  if (!tok || !TOKEN_RE.test(String(rec.managementToken || ""))) {
    return false;
  }
  try {
    return crypto.timingSafeEqual(Buffer.from(tok), Buffer.from(rec.managementToken));
  } catch {
    return false;
  }
}

function send(res, code, obj) {
  res.statusCode = code;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(obj));
}

function originOf(req) {
  const proto = req.headers?.["x-forwarded-proto"] || "https";
  const host = req.headers?.host || "www.slidphilabs.com";
  return `${proto}://${host}`;
}

// --- Control tower (WS6): per-HQ file-backed registries/queues/runs. ---
function agentsFor(slug) {
  const reg = createAgentRegistry({ path: path.join(dataDir(), `${slug}.agents.jsonl`) });
  reg.load();
  return reg;
}
function approvalsFor(slug) {
  const q = createApprovalQueue({ path: path.join(dataDir(), `${slug}.approvals.jsonl`) });
  q.load();
  return q;
}
function hqLoopTripped(spec) {
  const trace = Array.isArray(spec && spec.trace) ? spec.trace
    : Array.isArray(spec && spec.steps) ? spec.steps : null;
  if (!trace || !trace.length) return false;
  const r = detectLoops({ trace });
  return !!(r && r.ok && r.tripped);
}
// Registry fns receive spec.args (run-executor contract), not the spec.
async function hqEcho(args) {
  return { receipts: [{ ok: true, echoed: args !== undefined ? args : {} }] };
}
function runsFor(slug) {
  return createRunManager({
    store: createFileStore({ path: path.join(dataDir(), `${slug}.runs.json`) }),
    // Offline echo-only executor (fail-closed unknown_fn) with the
    // LoopBreaker wired as the per-attempt kill check.
    executor: createRunExecutor({
      registry: { echo: hqEcho },
      isKilled: (spec) => hqLoopTripped(spec),
    }),
  });
}
/** Shared owner gate for control-tower actions; sends and returns rec/null. */
function ownerGate(req, res, body, q) {
  const v = validateSlug((body && body.name) || q.get("name"));
  if (!v.ok) { send(res, 400, { ok: false, reason: "bad_name" }); return null; }
  const rec = readRecord(v.slug);
  if (!rec) { send(res, 404, { ok: false, reason: "unknown_hq" }); return null; }
  if (!checkOwner(req, rec)) { send(res, 401, { ok: false, reason: "unauthorized" }); return null; }
  return { slug: v.slug, rec };
}

function readInput(req) {
  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return { __badJson: true };
    }
  }
  if (!body || typeof body !== "object") body = {};
  return { ...(req.query || {}), ...body };
}

export default async function hqHandler(req, res) {
  const input = readInput(req);
  if (input.__badJson) return send(res, 400, { ok: false, reason: "bad_json" });
  const action = String(input.action || "").toLowerCase();
  const body = input;
  const q = { get: (k) => input[k] };
  if (req.method === "POST" && action === "create") {
    const v = validateSlug(body && body.name);
    if (!v.ok) return send(res, 400, { ok: false, reason: "bad_name", detail: v.reason });
    const email = String((body && body.email) || "").trim();
    if (!EMAIL_RE.test(email)) return send(res, 400, { ok: false, reason: "bad_email" });
    if (readRecord(v.slug)) return send(res, 409, { ok: false, reason: "name_taken" });
    const origin = originOf(req);
    const r = await createCheckoutSession({ origin, slug: v.slug, email });
    if (!r.ok) {
      const code = r.reason === "no_key" ? 503 : 502;
      return send(res, code, { ok: false, reason: r.reason || "checkout_failed" });
    }
    return send(res, 200, { ok: true, url: r.url, sessionId: r.sessionId });
  }
  if (req.method === "POST" && action === "activate") {
    const sessionId = String((body && body.session_id) || "");
    if (sessionAlreadyUsed(sessionId)) {
      return send(res, 409, { ok: false, reason: "session_used" });
    }
    const r = await retrieveCheckoutSession(sessionId);
    if (!r.ok) return send(res, 402, { ok: false, reason: r.reason || "not_paid" });
    const slugRaw = String((r.metadata && r.metadata.slug) || "");
    const v = validateSlug(slugRaw);
    if (!v.ok || String(r.metadata.sku || "").toLowerCase() !== "hq") {
      return send(res, 402, { ok: false, reason: "wrong_product" });
    }
    if (readRecord(v.slug)) return send(res, 409, { ok: false, reason: "name_taken" });
    if (sessionAlreadyUsed(sessionId)) {
      return send(res, 409, { ok: false, reason: "session_used" });
    }
    const now = new Date().toISOString();
    const rec = {
      slug: v.slug,
      email: r.email || String(r.metadata.email || ""),
      status: "active",
      managementToken: crypto.randomBytes(32).toString("hex"),
      settings: {
        displayName: v.slug,
        alertEmail: "",
        dailyCapCents: 0,
        webhookUrl: "",
        psiEnabled: false,
      },
      stripeSession: sessionId,
      created: now,
      updated: now,
    };
    writeRecord(v.slug, rec);
    return send(res, 200, {
      ok: true,
      slug: v.slug,
      url: `/hq/${v.slug}`,
      managementToken: rec.managementToken,
    });
  }
  if (req.method === "GET" && action === "status") {
    const v = validateSlug(q.get("name"));
    if (!v.ok) return send(res, 400, { ok: false, reason: "bad_name" });
    const rec = readRecord(v.slug);
    if (!rec) return send(res, 404, { ok: false, reason: "unknown_hq" });
    return send(res, 200, {
      ok: true,
      slug: v.slug,
      exists: true,
      active: rec.status === "active",
    });
  }
  if (req.method === "GET" && action === "settings") {
    const v = validateSlug(q.get("name"));
    if (!v.ok) return send(res, 400, { ok: false, reason: "bad_name" });
    const rec = readRecord(v.slug);
    if (!rec) return send(res, 404, { ok: false, reason: "unknown_hq" });
    if (!checkOwner(req, rec)) return send(res, 401, { ok: false, reason: "unauthorized" });
    return send(res, 200, { ok: true, settings: rec.settings });
  }
  if ((req.method === "PATCH" || req.method === "POST") && action === "settings") {
    const v = validateSlug((body && body.name) || q.get("name"));
    if (!v.ok) return send(res, 400, { ok: false, reason: "bad_name" });
    const rec = readRecord(v.slug);
    if (!rec) return send(res, 404, { ok: false, reason: "unknown_hq" });
    if (!checkOwner(req, rec)) return send(res, 401, { ok: false, reason: "unauthorized" });
    const sv = validateSettings(body && body.settings);
    if (!sv.ok) return send(res, 400, { ok: false, reason: sv.reason });
    rec.settings = { ...rec.settings, ...sv.settings };
    rec.updated = new Date().toISOString();
    writeRecord(v.slug, rec);
    return send(res, 200, { ok: true, settings: rec.settings });
  }
  // Coordination room — human monitors N agents in one HQ chat window.
  if (req.method === "GET" && action === "coord_history") {
    const v = validateSlug(q.get("name"));
    if (!v.ok) return send(res, 400, { ok: false, reason: "bad_name" });
    const rec = readRecord(v.slug);
    if (!rec) return send(res, 404, { ok: false, reason: "unknown_hq" });
    if (!checkOwner(req, rec)) return send(res, 401, { ok: false, reason: "unauthorized" });
    const limit = q.get("limit");
    const messages = readCoordHistory(dataDir(), v.slug, limit);
    return send(res, 200, { ok: true, slug: v.slug, messages });
  }
  if (req.method === "GET" && action === "coord_peers") {
    const v = validateSlug(q.get("name"));
    if (!v.ok) return send(res, 400, { ok: false, reason: "bad_name" });
    const rec = readRecord(v.slug);
    if (!rec) return send(res, 404, { ok: false, reason: "unknown_hq" });
    if (!checkOwner(req, rec)) return send(res, 401, { ok: false, reason: "unauthorized" });
    const messages = readCoordHistory(dataDir(), v.slug, 500);
    return send(res, 200, { ok: true, slug: v.slug, peers: listCoordPeers(messages) });
  }
  if (req.method === "POST" && action === "coord_post") {
    const v = validateSlug((body && body.name) || q.get("name"));
    if (!v.ok) return send(res, 400, { ok: false, reason: "bad_name" });
    const rec = readRecord(v.slug);
    if (!rec) return send(res, 404, { ok: false, reason: "unknown_hq" });
    if (!checkOwner(req, rec)) return send(res, 401, { ok: false, reason: "unauthorized" });
    const built = buildMessage({
      from: body && body.from,
      role: (body && body.role) || "human",
      text: body && body.text,
      type: body && body.type,
    });
    if (!built.ok) return send(res, 400, { ok: false, reason: built.reason });
    const message = appendCoord(dataDir(), v.slug, built.message);
    return send(res, 200, { ok: true, slug: v.slug, message });
  }
  // --- Control tower actions (owner Bearer on every one) ---
  const TOWER = new Set([
    "agents_list", "agents_register", "agents_set_tier", "agents_kill",
    "agents_revoke", "agents_revive", "runs_list", "run_submit",
    "run_approve", "run_reject", "run_kill", "run_execute", "run_complete", "approvals_list",
    "incidents_list", "incident_open", "incident_resolve", "kill_status",
  ]);
  if (TOWER.has(action)) {
    const gate = ownerGate(req, res, body, q);
    if (!gate) return;
    const { slug, rec } = gate;
    const libOut = (r, extra = {}) =>
      r && r.ok ? send(res, 200, { ok: true, slug, ...extra, ...r })
        : send(res, 400, { ok: false, reason: (r && (r.reason || r.error)) || "failed" });
    try { fs.mkdirSync(dataDir(), { recursive: true }); } catch { /* load() fails closed */ }
    if (action === "agents_list") {
      return send(res, 200, { ok: true, slug, agents: agentsFor(slug).list({ hq_slug: slug }), risk_tiers: RISK_TIERS });
    }
    if (action === "agents_register") {
      return libOut(agentsFor(slug).register({ ...(body.agent || body), hq_slug: slug }));
    }
    if (action === "agents_set_tier") {
      return libOut(agentsFor(slug).setTier(body.agent_id, body.risk_tier));
    }
    if (action === "agents_kill") return libOut(agentsFor(slug).kill(body.agent_id));
    if (action === "agents_revoke") return libOut(agentsFor(slug).revoke(body.agent_id));
    if (action === "agents_revive") return libOut(agentsFor(slug).revive(body.agent_id));
    if (action === "kill_status") {
      const agent = body.agent_id ? agentsFor(slug).get(body.agent_id) : null;
      const verdict = checkKill({ settings: rec.settings || {}, agent: agent && agent.ok ? agent.agent : null });
      return send(res, 200, { ok: true, slug, ...verdict });
    }
    if (action === "runs_list") {
      return send(res, 200, { ok: true, slug, runs: runsFor(slug).listRuns() });
    }
    if (action === "run_submit") {
      const verdict = checkKill({ settings: rec.settings || {} });
      if (verdict.killed) return send(res, 403, { ok: false, reason: verdict.reason });
      const spec = (body && body.spec) || {};
      const bodyAgentId = String(body.agent_id || "");
      const specAgentId = String((spec && spec.agent_id) || "");
      const agentId = specAgentId || bodyAgentId;
      if (!agentId) return send(res, 400, { ok: false, reason: "agent_id_required" });
      if (bodyAgentId && specAgentId && bodyAgentId !== specAgentId) {
        return send(res, 400, { ok: false, reason: "agent_id_mismatch" });
      }
      let awaiting = body.awaiting_approval === true;
      const got = agentsFor(slug).get(agentId);
      if (!got.ok) return send(res, 403, { ok: false, reason: "unknown_agent" });
      const av = checkKill({ agent: got.agent });
      if (av.killed) return send(res, 403, { ok: false, reason: av.reason });
      if (got.agent.risk_tier === "act" || got.agent.risk_tier === "spend") awaiting = true;
      const mgr = runsFor(slug);
      const sub = mgr.submitRun(spec, { awaitingApproval: awaiting });
      if (!sub.ok) return libOut(sub);
      let approval = null;
      if (awaiting) {
        const enq = approvalsFor(slug).enqueue({
          run_id: sub.run_id, agent_id: agentId,
          verdict: String(body.verdict || "review"),
          findings: Array.isArray(body.findings) ? body.findings : [],
          expires_at: String(body.expires_at || ""),
        });
        approval = enq.ok ? enq.approval : null;
      }
      return send(res, 200, { ok: true, slug, run_id: sub.run_id, status: sub.status, approval });
    }
    if (action === "run_approve" || action === "run_reject") {
      const queue = approvalsFor(slug);
      const decided = action === "run_approve"
        ? queue.approve(body.approval_id, "owner") : queue.reject(body.approval_id, "owner");
      if (!decided.ok) return libOut(decided);
      const mgr = runsFor(slug);
      const moved = action === "run_approve"
        ? mgr.approveRun(decided.approval.run_id) : mgr.rejectRun(decided.approval.run_id);
      return libOut(moved, { approval: decided.approval });
    }
    if (action === "run_kill") return libOut(runsFor(slug).killRun(body.run_id));
    if (action === "run_execute") {
      // Fail-closed HQ gates preserved: ownerGate above already ran, and
      // the global/agent kill verdict still blocks execution.
      const verdict = checkKill({ settings: rec.settings || {} });
      if (verdict.killed) return send(res, 403, { ok: false, reason: verdict.reason });
      const mgr = runsFor(slug);
      const before = mgr.pollRun(body.run_id);
      const spec = before && before.ok ? before.run.spec : null;
      if (spec && hqLoopTripped(spec)) {
        const killed = mgr.killRun(body.run_id);
        return killed && killed.ok
          ? send(res, 400, { ok: false, reason: "loop_detected", slug, run: killed.run })
          : libOut(killed);
      }
      return libOut(await mgr.executeRun(body.run_id));
    }
    if (action === "run_complete") {
      return libOut(runsFor(slug).completeRun(body.run_id, body.result || {}));
    }
    if (action === "approvals_list") {
      return send(res, 200, { ok: true, slug, approvals: approvalsFor(slug).listApprovals() });
    }
    if (action === "incidents_list") {
      return send(res, 200, { ok: true, slug, incidents: approvalsFor(slug).listIncidents(body.open_only === true) });
    }
    if (action === "incident_open") return libOut(approvalsFor(slug).openIncident(body.incident || body));
    if (action === "incident_resolve") return libOut(approvalsFor(slug).resolveIncident(body.incident_id || body.id, "owner"));
  }
  return send(res, 404, { ok: false, reason: "unknown_action" });
}
