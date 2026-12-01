/**
 * Outcome escrow 0.1.0 — outcome-gated settlement interface.
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 *
 * State machine: held -> released | refunded | slashed. Release REQUIRES a
 * verified OutcomeReceipt (verdict pass + output_digest == expected, or an
 * adapters.verifyReceipt pass); unattested outcomes stay held. Settlement
 * instructions are emitted unsigned — the money rail (Tollkeeper/warrant
 * reserve/settle, an external owner) executes them; this module never moves
 * money itself. Store failures return visible envelopes, never silent held.
 */
import { randomBytes } from "node:crypto";

export const ESCROW_VERSION = 1;
export const ESCROW_STATES = Object.freeze(["held", "released", "refunded", "slashed"]);

function isPlain(v) { return v !== null && typeof v === "object" && !Array.isArray(v); }
function text(v) { return v == null ? "" : String(v); }
function cents(v) {
  const n = Math.floor(Number(v));
  return Number.isSafeInteger(n) && n > 0 ? n : 0;
}
export function escrowStoreError(error, detail) {
  return { ok: false, error: error || "store_write_failed", display: `Escrow update failed (${error || "store_write_failed"}). Funds remain held; no settlement was recorded.${detail ? ` Detail: ${text(detail).slice(0, 200)}` : ""}` };
}

export function createMemoryEscrowStore() {
  const byId = new Map();
  return {
    save(row) { byId.set(row.id, JSON.parse(JSON.stringify(row))); return { ok: true }; },
    get(id) { const r = byId.get(id); return { ok: true, row: r ? JSON.parse(JSON.stringify(r)) : null }; },
    list() { return { ok: true, rows: [...byId.values()].map((r) => JSON.parse(JSON.stringify(r))) }; },
  };
}

export function verifyOutcomeForRelease(receipt, escrow, adapters = {}) {
  if (!isPlain(receipt)) return { ok: false, reason: "missing_receipt" };
  if (typeof adapters.verifyReceipt === "function") {
    const r = adapters.verifyReceipt(receipt, escrow);
    if (r && r.ok === true) return { ok: true, via: "adapter" };
    return { ok: false, reason: text(r?.reason) || "outcome_unverified" };
  }
  if (receipt.verdict !== "pass" && receipt.ok !== true) return { ok: false, reason: "outcome_not_pass" };
  const dig = text(receipt.output_digest || receipt.sha256).toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(dig)) return { ok: false, reason: "missing_output_digest" };
  if (escrow.expected_digest && dig !== text(escrow.expected_digest).toLowerCase()) return { ok: false, reason: "digest_mismatch" };
  if (escrow.task_id && receipt.task_id && receipt.task_id !== escrow.task_id) return { ok: false, reason: "task_mismatch" };
  return { ok: true, via: "receipt_digest" };
}

export function createOutcomeEscrow(adapters = {}) {
  const store = adapters.store || createMemoryEscrowStore();
  const now = typeof adapters.now === "function" ? adapters.now : () => new Date().toISOString();

  function save(row) {
    let w; try { w = store.save(row); } catch (e) { return escrowStoreError("store_write_failed", e?.message || e); }
    if (!w || w.ok === false) return (w && w.error) ? w : escrowStoreError("store_write_failed", w?.reason);
    return { ok: true };
  }
  function load(id) {
    let r; try { r = store.get(id); } catch (e) { return escrowStoreError("corrupt_store", e?.message || e); }
    if (!r || r.ok === false) return r || escrowStoreError("corrupt_store");
    if (!r.row) return { ok: false, reason: "unknown_escrow" };
    return { ok: true, escrow: r.row };
  }

  function hold(input = {}) {
    const src = isPlain(input) ? input : {};
    const amount_cents = cents(src.amount_cents);
    if (!amount_cents) return { ok: false, reason: "bad_amount" };
    if (!text(src.task_id).trim()) return { ok: false, reason: "missing_task_id" };
    const row = {
      v: ESCROW_VERSION, id: text(src.id).trim() || `esc_${randomBytes(8).toString("hex")}`,
      task_id: text(src.task_id), warrant_id: text(src.warrant_id) || null,
      reservation_id: text(src.reservation_id) || null, agent_id: text(src.agent_id) || null,
      amount_cents, state: "held", expected_digest: text(src.expected_digest).toLowerCase() || null,
      created_at: now(), settled_at: null, receipt_id: null, label: "assumption",
    };
    const w = save(row); if (!w.ok) return w;
    return { ok: true, escrow: row, instruction: { type: "hold", escrow_id: row.id, amount_cents, signed: false } };
  }

  function transition(id, next, patch) {
    const got = load(id); if (!got.ok) return got;
    const row = got.escrow;
    if (row.state !== "held") return { ok: false, reason: "escrow_not_held", escrow: row };
    const updated = { ...row, ...patch, state: next, settled_at: now() };
    const w = save(updated); if (!w.ok) return w;
    return { ok: true, escrow: updated };
  }

  function release(id, { receipt } = {}) {
    const got = load(id); if (!got.ok) return got;
    const chk = verifyOutcomeForRelease(receipt, got.escrow, adapters);
    if (!chk.ok) return { ok: false, reason: chk.reason || "outcome_unverified", escrow: got.escrow };
    const r = transition(id, "released", { receipt_id: text(receipt.id) || null });
    if (!r.ok) return r;
    return { ...r, instruction: { type: "release", escrow_id: r.escrow.id, amount_cents: r.escrow.amount_cents, warrant_id: r.escrow.warrant_id, reservation_id: r.escrow.reservation_id, receipt_digest: text(receipt.output_digest || receipt.sha256), signed: false } };
  }

  function refund(id, { reason } = {}) {
    if (!text(reason).trim()) return { ok: false, reason: "reason_required" };
    const r = transition(id, "refunded", { refund_reason: text(reason).slice(0, 240) });
    if (!r.ok) return r;
    return { ...r, instruction: { type: "refund", escrow_id: r.escrow.id, amount_cents: r.escrow.amount_cents, signed: false } };
  }

  function slash(id, { amount_cents, reason } = {}) {
    if (!text(reason).trim()) return { ok: false, reason: "reason_required" };
    const got = load(id); if (!got.ok) return got;
    const amt = amount_cents == null ? got.escrow.amount_cents : cents(amount_cents);
    if (!amt) return { ok: false, reason: "bad_amount" };
    if (amt > got.escrow.amount_cents) return { ok: false, reason: "slash_exceeds_held", escrow: got.escrow };
    const remaining = got.escrow.amount_cents - amt;
    // Full slash closes; partial slash stays held with the remainder.
    if (remaining > 0) {
      const updated = { ...got.escrow, amount_cents: remaining, slashed_cents: (got.escrow.slashed_cents || 0) + amt, slash_reason: text(reason).slice(0, 240) };
      const w = save(updated); if (!w.ok) return w;
      return { ok: true, escrow: updated, instruction: { type: "slash", escrow_id: updated.id, amount_cents: amt, remaining_cents: remaining, signed: false } };
    }
    const r = transition(id, "slashed", { slashed_cents: (got.escrow.slashed_cents || 0) + amt, slash_reason: text(reason).slice(0, 240) });
    if (!r.ok) return r;
    return { ...r, instruction: { type: "slash", escrow_id: r.escrow.id, amount_cents: amt, remaining_cents: 0, signed: false } };
  }

  return { hold, release, refund, slash, get: load, store };
}
