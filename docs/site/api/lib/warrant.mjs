/**
 * Warrant - signed mandate + receipts for a Rider identity.
 * Rider says who acted. Warrant says what they may do. A receipt is the paper trail.
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 */
import { createHmac, createHash, randomBytes, timingSafeEqual } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { isOwnerAgent } from "./owner-gratis.mjs";
import { issueCapException, verifyCapException, effectiveCaps } from "./cap-exception.mjs";

export const RIDER_VERIFY_URL =
  process.env.RIDER_VERIFY_URL || "https://rider.slidphilabs.com/api/rider/verify";
export const FREE_RECEIPTS_PER_DAY = 10;
export const FREE_ISSUES_PER_DAY = 3;
export const ACTIONS = Object.freeze(["spend", "fetch", "publish", "compress", "invoke"]);

function dataDir() {
  const d =
    process.env.WARRANT_DIR ||
    path.join(process.env.AUTH_DIR || (fs.existsSync("/data") ? "/data" : path.join(process.cwd(), "data")), "warrant");
  fs.mkdirSync(d, { recursive: true });
  fs.mkdirSync(path.join(d, "warrants"), { recursive: true });
  fs.mkdirSync(path.join(d, "receipts"), { recursive: true });
  fs.mkdirSync(path.join(d, "reservations"), { recursive: true });
  return d;
}

/** M5: one required secret per purpose. WARRANT_SECRET only
 * (>=16 chars); no on-disk generation. Throws when unset/short, so
 * warrant operations fail closed instead of signing under a
 * generated secret. Deployments that relied on secret.txt must set
 * WARRANT_SECRET to the existing disk value (or accept
 * re-issuance). */
function secret() {
  const env = (process.env.WARRANT_SECRET || "").trim();
  if (env.length >= 16) return env;
  throw new Error("WARRANT_SECRET is not set (16+ characters required); warrant operations are disabled until it is set");
}

function b64url(buf) {
  return Buffer.from(buf).toString("base64url");
}

function hmac(text) {
  return createHmac("sha256", secret()).update(text).digest();
}

function signPayload(payload) {
  const body = b64url(JSON.stringify(payload));
  const sig = b64url(hmac(body));
  return `w1.${body}.${sig}`;
}

function parseToken(token) {
  if (typeof token !== "string") return { ok: false, reason: "missing_warrant" };
  const parts = token.trim().split(".");
  if (parts.length !== 3 || parts[0] !== "w1") return { ok: false, reason: "bad_format" };
  const [_, body, sig] = parts;
  const expect = b64url(hmac(body));
  const a = Buffer.from(sig);
  const b = Buffer.from(expect);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return { ok: false, reason: "bad_signature" };
  let payload;
  try {
    payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return { ok: false, reason: "bad_payload" };
  }
  return { ok: true, payload };
}

function warrantPath(id) {
  return path.join(dataDir(), "warrants", `${id}.json`);
}
function receiptPath(id) {
  return path.join(dataDir(), "receipts", `${id}.json`);
}
function reservationPath(id) {
  return path.join(dataDir(), "reservations", `${id}.json`);
}
function meterPath() {
  return path.join(dataDir(), "meter.json");
}

function loadJson(p, fallback) {
  try {
    return JSON.parse(fs.readFileSync(p, "utf8"));
  } catch {
    return fallback;
  }
}
function saveJson(p, obj) {
  fs.writeFileSync(p, JSON.stringify(obj, null, 2));
}

/** M6: mutual exclusion over the warrant files on the shared volume.
 * A lock file is owned by the random id written into it. A waiter
 * spins up to LOCK_WAIT_MS, then refuses (lock_timeout) instead of
 * stealing the lock — the old code unlinked any lock after 3s and
 * the previous holder's finally could unlink a new holder's lock,
 * letting two holders enter the reserve/settle critical section
 * concurrently. A lock is reclaimed only when its mtime is older
 * than LOCK_STALE_MS (crashed holder). On exit, only the owner's
 * own lock file is removed, never another holder's. */
const LOCK_WAIT_MS = 5000;
const LOCK_STALE_MS = 30000;

function withLock(name, fn) {
  const safe = String(name || "x").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 80) || "x";
  const dir = path.join(dataDir(), "locks");
  fs.mkdirSync(dir, { recursive: true });
  const lock = path.join(dir, safe + ".lock");
  const owner = randomBytes(8).toString("hex");
  const start = Date.now();
  let held = false;
  for (;;) {
    try {
      const fd = fs.openSync(lock, "wx");
      try { fs.writeFileSync(fd, owner); } finally { fs.closeSync(fd); }
      held = true;
      break;
    } catch (e) {
      if (e.code !== "EEXIST") throw e;
      // Lock held: reclaim only if stale (crashed holder).
      let stale = false;
      try { stale = Date.now() - fs.statSync(lock).mtimeMs > LOCK_STALE_MS; } catch { stale = false; }
      if (stale) {
        try { fs.unlinkSync(lock); } catch { /* lost the race; retry */ }
        continue;
      }
      if (Date.now() - start > LOCK_WAIT_MS) {
        return { ok: false, reason: "lock_timeout" };
      }
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 10);
    }
  }
  try {
    return fn();
  } finally {
    if (held) {
      try {
        if (fs.readFileSync(lock, "utf8") === owner) fs.unlinkSync(lock);
      } catch { /* lock already gone or replaced; never unlink another holder's */ }
    }
  }
}

function findIdempotent(warrant, key) {
  if (!key) return null;
  for (const id of warrant.reservations || []) {
    const row = loadJson(reservationPath(id), null);
    if (row && row.idempotency_key === key) return row;
  }
  return null;
}

const BREACH_REASONS = new Set([
  "usd_exhausted",
  "calls_exhausted",
  "host_not_allowed",
  "action_not_allowed",
  "revoked",
  "expired",
]);

/** POST a refusal when WARRANT_WEBHOOK_URL is set. No token is included. */
export async function notifyBreach(reason, extra = {}, fetchImpl = globalThis.fetch) {
  const url = String(process.env.WARRANT_WEBHOOK_URL || "").trim();
  if (!url || !BREACH_REASONS.has(reason)) return { sent: false };
  try {
    const res = await fetchImpl(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ event: "warrant.breach", reason, ...extra }),
    });
    return { sent: res.ok === true };
  } catch {
    return { sent: false };
  }
}

/** Map a rider verify result to the four answers a counterparty is allowed to show. */
export function classifyCounterparty(result) {
  if (result && result.valid === true) return { verdict: "valid", rider: result.rider || null };
  const reason = String((result && result.reason) || "");
  if (/expired/i.test(reason)) return { verdict: "expired", reason };
  if (/revoked/i.test(reason)) return { verdict: "revoked", reason };
  return { verdict: "invalid", reason: reason || "invalid" };
}

function dayKey(d = new Date()) {
  return d.toISOString().slice(0, 10);
}

export function hostAllowed(allow, host) {
  const h = String(host || "")
    .trim()
    .toLowerCase()
    .replace(/:\d+$/, "");
  if (!h) return false;
  const rules = Array.isArray(allow) ? allow : [];
  for (const raw of rules) {
    const r = String(raw || "").trim().toLowerCase();
    if (!r) continue;
    if (r === "*") return true;
    if (r === h) return true;
    if (r.startsWith(".") && h.endsWith(r)) return true;
    if (r.startsWith("*.") && h.endsWith(r.slice(1))) return true;
  }
  return false;
}

function cleanActions(list) {
  const out = [];
  for (const a of Array.isArray(list) ? list : []) {
    const s = String(a || "").toLowerCase();
    if (ACTIONS.includes(s) && !out.includes(s)) out.push(s);
  }
  return out.length ? out : ["invoke"];
}

function cleanHosts(list) {
  const out = [];
  for (const h of Array.isArray(list) ? list : []) {
    const s = String(h || "").trim().toLowerCase();
    if (s && !out.includes(s)) out.push(s);
  }
  return out.length ? out : ["www.slidphilabs.com"];
}

export const DELEGATION_MODES = Object.freeze(["self", "act-for", "act-as"]);
export const MAX_CHAIN = 8;

/** Normalize a delegation chain: [{ actor, mode }], root first. */
export function cleanChain(list) {
  const out = [];
  for (const link of Array.isArray(list) ? list : []) {
    if (out.length >= MAX_CHAIN) break;
    const actor = String((link && link.actor) || "").trim().slice(0, 120);
    if (!actor) continue;
    const mode = String((link && link.mode) || "act-for").toLowerCase();
    out.push({ actor, mode: DELEGATION_MODES.includes(mode) ? mode : "act-for" });
    if (out.length === 1) out[0] = { actor: out[0].actor, mode: "self" };
  }
  return out;
}

/** Find the acting link for an actor, or null. */
export function matchChain(chain, actor) {
  const a = String(actor || "").trim();
  if (!a) return null;
  return (Array.isArray(chain) ? chain : []).find((l) => l && l.actor === a) || null;
}

/** Normalize evidence lineage ids: short strings, capped. */
export function cleanEvidenceIds(list) {
  const out = [];
  for (const e of Array.isArray(list) ? list : []) {
    const s = String(e || "").trim().slice(0, 64);
    if (s && !out.includes(s)) out.push(s);
    if (out.length >= 16) break;
  }
  return out;
}

/**
 * Verify a rider token against the Rider verify endpoint. The URL is a
 * configurable adapter: pass { verifyUrl } to point anywhere (tests inject
 * a mock URL + fetchImpl and never touch the network); the default is null,
 * which falls back to RIDER_VERIFY_URL (env RIDER_VERIFY_URL, else the
 * hosted agentrider endpoint). fetchImpl is injectable (default
 * globalThis.fetch). Fail-closed: timeouts, network errors, and bad bodies
 * return { valid:false, reason }, never throw.
 */
export async function verifyRiderToken(token, { verifyUrl = null, fetchImpl = globalThis.fetch } = {}) {
  if (!token || typeof token !== "string") return { valid: false, reason: "missing_rider" };
  const verifyEndpoint = verifyUrl === null || verifyUrl === undefined ? RIDER_VERIFY_URL : String(verifyUrl || "");
  if (!verifyEndpoint) return { valid: false, reason: "rider_verify_unconfigured" };
  if (typeof fetchImpl !== "function") return { valid: false, reason: "rider_unreachable" };
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetchImpl(verifyEndpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ rider: token }),
      signal: ctrl.signal,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.valid === false) {
      return { valid: false, reason: json.reason || `rider_http_${res.status}` };
    }
    if (json.valid && json.rider) return { valid: true, rider: json.rider };
    if (json.rider) return { valid: true, rider: json.rider };
    return { valid: false, reason: json.reason || "rider_unverified" };
  } catch (e) {
    return { valid: false, reason: e.name === "AbortError" ? "rider_timeout" : "rider_unreachable" };
  } finally {
    clearTimeout(t);
  }
}

function takeMeter(kind, key, cap) {
  const meter = loadJson(meterPath(), {});
  const day = dayKey();
  if (!meter[day]) meter[day] = {};
  if (!meter[day][kind]) meter[day][kind] = {};
  const n = Number(meter[day][kind][key] || 0);
  if (n >= cap) return { ok: false, used: n, cap };
  meter[day][kind][key] = n + 1;
  saveJson(meterPath(), meter);
  return { ok: true, used: n + 1, cap };
}

export function issueWarrant({
  rider,
  actions,
  allow_hosts,
  max_usd = 1,
  max_calls = 20,
  ttl_seconds = 3600,
  demo = false,
  paid = false,
  chain: chainIn = [],
} = {}) {
  const now = Math.floor(Date.now() / 1000);
  const ttl = Math.max(30, Math.min(Number(ttl_seconds) || 3600, 7 * 24 * 3600));
  const agent_id = rider?.agent_id || (demo ? "demo" : "");
  const operator_id = rider?.operator_id || (demo ? "demo" : "");
  if (!agent_id) return { ok: false, reason: "missing_agent" };
  const chain = cleanChain(chainIn);
  if (chain.length && chain[0].actor !== operator_id) return { ok: false, reason: "chain_root_mismatch" };

  const owner = isOwnerAgent(agent_id);
  if (!paid && !demo && !owner) {
    const m = takeMeter("issue", operator_id || agent_id, FREE_ISSUES_PER_DAY);
    if (!m.ok) return { ok: false, reason: "free_issue_cap", ...m, sku: "warrant-month" };
  }

  const id = (demo ? "wrt_demo_" : "wrt_") + randomBytes(8).toString("hex");
  const payload = {
    v: 1,
    id,
    agent_id,
    operator_id,
    rider_jti: rider?.jti || null,
    level: rider?.level || (demo ? "L0" : null),
    actions: demo ? ["invoke"] : cleanActions(actions),
    allow_hosts: demo ? ["www.slidphilabs.com", "www.slidphilabs.com"] : cleanHosts(allow_hosts),
    chain,
    max_usd: Math.max(0, Number(max_usd) || 0),
    max_calls: Math.max(1, Math.min(Number(max_calls) || 20, 10000)),
    demo: !!demo,
    iat: now,
    exp: now + ttl,
  };
  const token = signPayload(payload);
  const record = {
    ...payload,
    remaining_usd: payload.max_usd,
    reserved_usd: 0,
    remaining_calls: payload.max_calls,
    revoked: false,
    receipts: [],
    reservations: [],
  };
  saveJson(warrantPath(id), record);
  return { ok: true, warrant: record, token, header_to_send: "X-Agent-Warrant" };
}

export function readWarrant(token) {
  const parsed = parseToken(token);
  if (!parsed.ok) return parsed;
  const rec = loadJson(warrantPath(parsed.payload.id), null);
  if (!rec) return { ok: false, reason: "unknown_warrant" };
  if (rec.revoked) return { ok: false, reason: "revoked", warrant: rec };
  const now = Math.floor(Date.now() / 1000);
  if (rec.exp && now > rec.exp) return { ok: false, reason: "expired", warrant: rec };
  return { ok: true, warrant: rec, payload: parsed.payload };
}

/** Issue a signed expiring cap exception for a warrant, under the warrant secret. */
export function issueWarrantCapException(input = {}) {
  return issueCapException(input, { secret: secret() });
}

/** Verify a cap-exception token against a warrant id, under the warrant secret. */
export function verifyWarrantCapException(token, warrant_id, opts = {}) {
  return verifyCapException(token, { warrant_id, now: opts.now }, { secret: secret() });
}

export function verifyWarrant(token, { host, action, actor, delegation_mode, usd, cap_exception } = {}) {
  const got = readWarrant(token);
  if (!got.ok) return got;
  const w = got.warrant;
  // Signed expiring cap exception: check-time headroom only, never stored.
  let caps = { remaining_usd: w.remaining_usd, remaining_calls: w.remaining_calls, cap_exception_applied: false };
  if (cap_exception) {
    const ex = verifyWarrantCapException(cap_exception, w.id);
    if (!ex.ok) return { ok: false, reason: ex.reason || "bad_cap_exception", warrant: w };
    caps = effectiveCaps(w, ex);
  }
  if (action && !w.actions.includes(String(action).toLowerCase())) {
    return { ok: false, reason: "action_not_allowed", warrant: w };
  }
  if (host && !hostAllowed(w.allow_hosts, host)) {
    return { ok: false, reason: "host_not_allowed", warrant: w };
  }
  if (actor && Array.isArray(w.chain) && w.chain.length) {
    const link = matchChain(w.chain, actor);
    if (!link) return { ok: false, reason: "actor_not_in_chain", warrant: w };
    if (delegation_mode && link.mode !== String(delegation_mode).toLowerCase()) {
      return { ok: false, reason: "mode_mismatch", warrant: w };
    }
  }
  if (caps.remaining_calls <= 0) return { ok: false, reason: "calls_exhausted", warrant: w };
  // Pre-spend dollar gate: when the caller states the expected cost, reject
  // BEFORE the job runs instead of only at receipt time (after the spend).
  // remaining_usd is already net of outstanding reservations.
  if (usd !== undefined && usd !== null) {
    const cost = Math.max(0, Number(usd) || 0);
    if (cost > (caps.remaining_usd || 0) + 1e-9) {
      return { ok: false, reason: "usd_exhausted", warrant: w };
    }
  }
  return { ok: true, warrant: w, cap_exception_applied: caps.cap_exception_applied };
}

// Reserve the expected cost BEFORE the job runs, so two concurrent checks
// cannot both pass against the same remaining balance (TOCTOU). The reserve
// deducts remaining_usd immediately; fileReceipt with the reservation id
// settles it without deducting twice, and releaseReservation refunds it if
// the job never runs. remaining_calls is only consumed at receipt time, so
// a failed or cancelled job does not burn a call.
export function reserveWarrant({ token, host, action, usd = 0, idempotency_key, cap_exception } = {}) {
  const parsed = parseToken(token);
  if (!parsed.ok) return parsed;
  const warrantId = parsed.payload && parsed.payload.id;
  if (!warrantId) return { ok: false, reason: "unknown_warrant" };
  const key = idempotency_key ? String(idempotency_key).trim().slice(0, 80) : "";
  return withLock("w-" + warrantId, () => {
    const got = readWarrant(token);
    if (!got.ok) return got;
    const prior = findIdempotent(got.warrant, key);
    if (prior) return { ok: true, idempotent: true, reservation: prior, warrant: publicWarrant(got.warrant) };
    const check = verifyWarrant(token, { host, action, usd, cap_exception });
    if (!check.ok) return check;
    const w = check.warrant;
    const cost = Math.max(0, Number(usd) || 0);
    const id = "rsv_" + randomBytes(8).toString("hex");
    const reservation = {
      v: 1,
      id,
      warrant_id: w.id,
      agent_id: w.agent_id,
      operator_id: w.operator_id,
      action: String(action || "invoke").toLowerCase(),
      host: String(host || "").toLowerCase(),
      usd: cost,
      idempotency_key: key || null,
      settled: false,
      released: false,
      ts: new Date().toISOString(),
    };
    w.remaining_usd = Math.max(0, +(w.remaining_usd - cost).toFixed(6));
    w.reserved_usd = +( (w.reserved_usd || 0) + cost ).toFixed(6);
    w.reservations = [...(w.reservations || []), id];
    saveJson(warrantPath(w.id), w);
    saveJson(reservationPath(id), reservation);
    return { ok: true, idempotent: false, reservation, warrant: publicWarrant(w) };
  });
}

/** Release (refund) an unsettled reservation. M6: externally
 * reachable callers must present the warrant token the reservation
 * was made against; the token is verified UNDER the lock and must
 * match the reservation's warrant_id, so knowing/guessing an rsv_
 * id alone cannot defeat the double-spend hold. `internal: true`
 * is only for the server releasing its own hold in the same
 * request flow (payment-gateway releasePolicy, governed-dispatch)
 * — grep for `internal: true` to audit every bypass. */
export function releaseReservation(reservationId, { token, internal = false } = {}) {
  const peek = loadJson(reservationPath(String(reservationId || "")), null);
  if (!peek) return { ok: false, reason: "unknown_reservation" };
  return withLock("w-" + peek.warrant_id, () => {
    const r = loadJson(reservationPath(peek.id), null);
    if (!r) return { ok: false, reason: "unknown_reservation" };
    if (r.settled) return { ok: false, reason: "reservation_settled" };
    if (r.released) return { ok: false, reason: "reservation_released" };
    if (!internal) {
      if (!token || typeof token !== "string") return { ok: false, reason: "warrant_required" };
      const got = readWarrant(token);
      if (!got.ok) return { ok: false, reason: got.reason || "warrant_invalid" };
      if (got.warrant.id !== r.warrant_id) return { ok: false, reason: "warrant_mismatch" };
    }
    const w = loadJson(warrantPath(r.warrant_id), null);
    if (!w) return { ok: false, reason: "unknown_warrant" };
    r.released = true;
    w.remaining_usd = +( (w.remaining_usd || 0) + r.usd ).toFixed(6);
    w.reserved_usd = Math.max(0, +( (w.reserved_usd || 0) - r.usd ).toFixed(6));
    saveJson(warrantPath(w.id), w);
    saveJson(reservationPath(r.id), r);
    return { ok: true, reservation: r, warrant: publicWarrant(w) };
  });
}

export function fileReceipt({
  token,
  action,
  host,
  usd = 0,
  reservation_id,
  request_sha256,
  result_sha256,
  note,
  paid = false,
  actor,
  evidence_ids,
  parent_receipt,
} = {}) {
  const parsed = parseToken(token);
  if (!parsed.ok) return parsed;
  const warrantId = parsed.payload && parsed.payload.id;
  if (!warrantId) return { ok: false, reason: "unknown_warrant" };
  return withLock("w-" + warrantId, () => fileReceiptLocked({
    token, action, host, usd, reservation_id, request_sha256, result_sha256,
    note, paid, actor, evidence_ids, parent_receipt,
  }));
}

function fileReceiptLocked({
  token,
  action,
  host,
  usd = 0,
  reservation_id,
  request_sha256,
  result_sha256,
  note,
  paid = false,
  actor,
  evidence_ids,
  parent_receipt,
} = {}) {
  const check = verifyWarrant(token, { host, action, actor });
  if (!check.ok) return check;
  const w = check.warrant;
  let cost = Math.max(0, Number(usd) || 0);
  let reservation = null;
  if (reservation_id) {
    // Settling a pre-spend reservation: the cost was already deducted at
    // reserve time, so it must NOT be deducted again here.
    reservation = loadJson(reservationPath(String(reservation_id)), null);
    if (!reservation) return { ok: false, reason: "unknown_reservation", warrant: w };
    if (reservation.settled) return { ok: false, reason: "reservation_settled", warrant: w };
    if (reservation.released) return { ok: false, reason: "reservation_released", warrant: w };
    if (reservation.warrant_id !== w.id) return { ok: false, reason: "reservation_mismatch", warrant: w };
    if (action && String(action).toLowerCase() !== reservation.action) {
      return { ok: false, reason: "action_not_allowed", warrant: w };
    }
    if (host && String(host).toLowerCase() !== reservation.host) {
      return { ok: false, reason: "host_not_allowed", warrant: w };
    }
    cost = reservation.usd;
  } else if (cost > w.remaining_usd + 1e-9) {
    return { ok: false, reason: "usd_exhausted", warrant: w };
  }

  if (!paid && !w.demo && !isOwnerAgent(w.agent_id)) {
    const m = takeMeter("receipt", w.operator_id || w.agent_id, FREE_RECEIPTS_PER_DAY);
    if (!m.ok) return { ok: false, reason: "free_receipt_cap", ...m, sku: "warrant-month" };
  }

  const id = "rcp_" + randomBytes(8).toString("hex");
  const receipt = {
    v: 1,
    id,
    warrant_id: w.id,
    reservation_id: reservation ? reservation.id : null,
    agent_id: w.agent_id,
    operator_id: w.operator_id,
    action: String(action || "invoke").toLowerCase(),
    host: String(host || "").toLowerCase(),
    usd: cost,
    request_sha256: request_sha256 ? String(request_sha256) : null,
    result_sha256: result_sha256 ? String(result_sha256) : null,
    note: note ? String(note).slice(0, 240) : null,
    actor: actor ? String(actor).slice(0, 120) : w.agent_id,
    evidence_ids: cleanEvidenceIds(evidence_ids),
    parent_receipt: parent_receipt ? String(parent_receipt).slice(0, 64) : null,
    ts: new Date().toISOString(),
  };
  if (reservation) {
    reservation.settled = true;
    w.reserved_usd = Math.max(0, +( (w.reserved_usd || 0) - cost ).toFixed(6));
    saveJson(reservationPath(reservation.id), reservation);
  } else {
    w.remaining_usd = Math.max(0, +(w.remaining_usd - cost).toFixed(6));
  }
  w.remaining_calls -= 1;
  w.receipts.push(id);
  saveJson(warrantPath(w.id), w);
  saveJson(receiptPath(id), receipt);
  return { ok: true, receipt, warrant: publicWarrant(w) };
}

export function revokeWarrant(token) {
  const got = readWarrant(token);
  if (!got.ok && got.reason !== "expired") return got;
  const w = got.warrant || loadJson(warrantPath(parseToken(token).payload?.id || ""), null);
  if (!w) return { ok: false, reason: "unknown_warrant" };
  w.revoked = true;
  saveJson(warrantPath(w.id), w);
  return { ok: true, warrant: publicWarrant(w) };
}

export function getWarrant(id) {
  const rec = loadJson(warrantPath(id), null);
  if (!rec) return { ok: false, reason: "unknown_warrant" };
  return { ok: true, warrant: publicWarrant(rec) };
}

export function getReceipt(id) {
  const rec = loadJson(receiptPath(id), null);
  if (!rec) return { ok: false, reason: "unknown_receipt" };
  return { ok: true, receipt: rec };
}

export function listReceipts(warrantId) {
  const rec = loadJson(warrantPath(warrantId), null);
  if (!rec) return { ok: false, reason: "unknown_warrant" };
  const receipts = (rec.receipts || []).map((id) => loadJson(receiptPath(id), null)).filter(Boolean);
  return { ok: true, warrant_id: warrantId, receipts };
}

export function publicWarrant(w) {
  if (!w) return null;
  return {
    id: w.id,
    agent_id: w.agent_id,
    operator_id: w.operator_id,
    rider_jti: w.rider_jti,
    level: w.level,
    actions: w.actions,
    allow_hosts: w.allow_hosts,
    chain: Array.isArray(w.chain) ? w.chain : [],
    max_usd: w.max_usd,
    max_calls: w.max_calls,
    remaining_usd: w.remaining_usd,
    reserved_usd: w.reserved_usd || 0,
    remaining_calls: w.remaining_calls,
    demo: !!w.demo,
    revoked: !!w.revoked,
    iat: w.iat,
    exp: w.exp,
    receipt_count: (w.receipts || []).length,
  };
}

export function sha256Hex(buf) {
  return createHash("sha256").update(buf).digest("hex");
}

export function productCard() {
  return {
    name: "Warrant",
    job: "Signed mandate + receipts for a Rider identity.",
    rider: "https://rider.slidphilabs.com",
    page: "https://www.slidphilabs.com/warrant",
    issue: "POST /api/warrant/issue",
    verify: "POST /api/warrant/verify",
    receipt: "POST /api/warrant/receipt",
    header: "X-Agent-Warrant",
    pairs_with: "X-Agent-Rider",
    price: { month: 8, year: 80, sku_month: "warrant-addon", sku_year: "warrant-addon-year" },
    free: { issues_per_day: FREE_ISSUES_PER_DAY, receipts_per_day: FREE_RECEIPTS_PER_DAY },
  };
}
