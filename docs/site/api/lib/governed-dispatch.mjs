/**
 * Governed dispatch 0.1.0 - Tollkeeper authorization before toll/dispatch.
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 *
 * Canonical order (architecture B3): policy/warrant authorize -> loop
 * pre-check -> warrant reserve (single USD root) -> dispatch -> warrant
 * receipt (settles the reservation, never double-deducts) -> trajectory
 * appendStep -> outcome-ledger append on EVERY terminal (allow, deny,
 * loop, error). Fails closed: a presented-but-invalid warrant, a tripped
 * loop, or a failed reserve never reaches dispatch. A failed outcome
 * append is VISIBLE ({ saved:false, error, display }); the dispatch
 * result is never reported as filed when the ledger write failed.
 *
 * "Governed" = the caller supplies a task_id (and, for priced toll tools,
 * a warrant token). Ungoverned legacy calls keep their prior behavior in
 * the caller; this module is only entered for governed runs.
 */
import { decide } from "./policy-decision.mjs";
import { createTrajectory, appendStep, sealTrajectory, digestValue } from "./trajectory.mjs";
import { defaultOutcomeLedger } from "./outcome-ledger.mjs";
import { detectLoops } from "./loop-breaker.mjs";
import {
  verifyWarrant as verifyWarrantImpl,
  reserveWarrant as reserveWarrantImpl,
  releaseReservation as releaseImpl,
  fileReceipt as fileReceiptImpl,
} from "./warrant.mjs";

export const GOVERNED_DISPATCH_VERSION = "0.1.0";

function text(v) { return v == null ? "" : String(v); }

export function createGovernedDispatcher(deps = {}) {
  const verifyWarrant = deps.verifyWarrant || verifyWarrantImpl;
  const reserveWarrant = deps.reserveWarrant || reserveWarrantImpl;
  const releaseReservation = deps.releaseReservation || releaseImpl;
  const fileReceipt = deps.fileReceipt || fileReceiptImpl;
  const ledger = deps.ledger || defaultOutcomeLedger;
  const secret = deps.secret !== undefined ? deps.secret : (process.env.TRAJECTORY_SECRET || "");
  const now = typeof deps.now === "function" ? deps.now : () => new Date().toISOString();
  const trajectories = new Map();
  const traces = new Map();

  function fileOutcome({ tool, task_id, run_id, agent_id, verdict, input, output }) {
    if (!task_id) return { saved: false, skipped: "no_task_id" };
    try {
      const r = ledger.append({
        stage: "dispatch", tool, task_id, run_id: run_id || null,
        agent_id: agent_id || null, verdict, input, output, at: now(),
      });
      if (!r || r.ok === false) {
        return {
          saved: false,
          error: (r && r.error) || "store_write_failed",
          display: (r && r.display) || "Outcome ledger write failed; the receipt was NOT saved.",
        };
      }
      return { saved: true, receipt: r.receipt };
    } catch (e) {
      return { saved: false, error: "store_write_failed", display: `Outcome ledger write failed (store_write_failed). The receipt was NOT saved. Detail: ${text(e && e.message || e).slice(0, 200)}` };
    }
  }

  function fileTrajectory({ tool, task_id, agent_id, input_digest, output_digest, receipt_id, seal }) {
    if (!task_id) return null;
    let traj = trajectories.get(task_id);
    if (!traj) {
      const c = createTrajectory({ task_id, agent_id }, { now });
      if (!c.ok) return { ok: false, reason: c.reason };
      traj = c.trajectory;
    }
    const a = appendStep(traj, { stage: "dispatch", tool, input_digest, output_digest, receipt_id: receipt_id || null, at: now() });
    if (!a.ok) return { ok: false, reason: a.reason };
    traj = a.trajectory;
    let sealed = false;
    if (seal) {
      if (secret) {
        const s = sealTrajectory(traj, { secret });
        if (s.ok) { traj = s.trajectory; sealed = true; }
      }
    }
    trajectories.set(task_id, traj);
    const trace = traces.get(task_id) || [];
    trace.push({ tool, input_digest, output_digest });
    traces.set(task_id, trace);
    return { ok: true, trajectory_id: traj.trajectory_id, head_digest: traj.head_digest, steps: traj.steps.length, sealed };
  }

  /**
   * input: { tool, args, dispatch, usd?, host?, action?, requireWarrant? }
   * dispatch: async () => result (only invoked on allow + reserve + no loop)
   */
  async function governedDispatch(input = {}) {
    const tool = text(input.tool).trim();
    const args = (input.args && typeof input.args === "object") ? input.args : {};
    const task_id = text(args.task_id || args.taskId).trim() || null;
    const run_id = text(args.run_id || args.runId).trim() || null;
    const agent_id = text(args.agent_id || args.agentId).trim() || null;
    const token = text(args.warrant || args.warrant_token).trim() || null;
    const action = text(input.action || args.action || "invoke").trim().toLowerCase() || "invoke";
    const host = text(input.host || args.host).trim() || null;
    const usd = input.usd == null ? null : Number(input.usd);
    const requireWarrant = input.requireWarrant === true || !!token;
    const input_digest = digestValue(args);

    const refuse = (reason, decision, verdict = "refused") => {
      const outcome = fileOutcome({ tool, task_id, run_id, agent_id, verdict, input: args, output: reason });
      const trajectory = fileTrajectory({ tool, task_id, agent_id, input_digest, output_digest: digestValue(reason), receipt_id: outcome.receipt && outcome.receipt.id, seal: false });
      return { ok: false, dispatched: false, error: reason, decision: decision || null, outcome, trajectory };
    };

    if (!tool) return refuse("missing_tool", null, "error");
    if (typeof input.dispatch !== "function") return refuse("missing_dispatch", null, "error");

    // 1. Tollkeeper authorization: warrant verification feeds the policy decision.
    let warrantCheck = null;
    if (token) {
      try { warrantCheck = verifyWarrant(token, { host, action, usd: usd == null ? undefined : usd }); }
      catch { warrantCheck = { ok: false, reason: "warrant_unverifiable" }; }
      if (!warrantCheck || typeof warrantCheck !== "object") warrantCheck = { ok: false, reason: "warrant_unverifiable" };
    }
    const { decision } = decide({
      subject: { agent_id, task_id, run_id, tool, action, host },
      usd, warrant_check: warrantCheck, require_warrant: requireWarrant,
    }, { now });
    if (decision.decision !== "allow") return refuse(decision.reason_code, decision);

    // 2. LoopBreaker pre-check over this task's filed trace (+ this call).
    if (task_id) {
      const prior = traces.get(task_id) || [];
      const loop = detectLoops({ trace: [...prior, { tool, input_digest, output_digest: "" }] });
      if (loop.ok && loop.tripped) return refuse("loop_detected", decision);
    }

    // 3. Reserve against the warrant BEFORE dispatch (USD root).
    let reservationId = null;
    if (token && usd != null && Number.isFinite(usd) && usd > 0) {
      let res;
      try { res = reserveWarrant({ token, host, action, usd, idempotency_key: text(args.idempotency_key) || undefined }); }
      catch { res = { ok: false, reason: "reserve_failed" }; }
      if (!res || res.ok === false) return refuse(text(res && (res.reason || res.error)) || "reserve_failed", decision);
      reservationId = res.reservation_id || res.reservationId || (res.reservation && res.reservation.id) || null;
    }

    // 4. Dispatch (provably downstream of allow + reserve + loop check).
    let result; let dispatchError = null;
    try { result = await input.dispatch(); }
    catch (e) { dispatchError = text((e && e.message) || e) || "dispatch_failed"; }

    if (dispatchError) {
      if (reservationId) { try { releaseReservation(reservationId, { internal: true }); } catch { /* release is best-effort; error stays visible below */ } }
      const outcome = fileOutcome({ tool, task_id, run_id, agent_id, verdict: "error", input: args, output: dispatchError });
      const trajectory = fileTrajectory({ tool, task_id, agent_id, input_digest, output_digest: digestValue(dispatchError), receipt_id: outcome.receipt && outcome.receipt.id, seal: args.seal_trajectory === true });
      return { ok: false, dispatched: true, error: dispatchError, decision, outcome, trajectory, reservation_id: reservationId, reservation_released: !!reservationId };
    }

    const okResult = !(result && typeof result === "object" && (result.ok === false || text(result.error)));
    const output_digest = digestValue(result == null ? "" : result);

    // 5. Settle the reservation with a warrant receipt (no double deduct).
    let warrantReceipt = null;
    if (token && reservationId) {
      try {
        warrantReceipt = fileReceipt({
          token, action, host, usd, reservation_id: reservationId,
          request_sha256: input_digest, result_sha256: output_digest,
          note: `governed-dispatch:${tool}`,
        });
      } catch (e) { warrantReceipt = { ok: false, reason: text((e && e.message) || e) || "receipt_failed" }; }
    }

    // 6+7. Trajectory step + outcome append on this terminal too.
    const outcome = fileOutcome({ tool, task_id, run_id, agent_id, verdict: okResult ? "pass" : "fail", input: args, output: result == null ? "" : result });
    const trajectory = fileTrajectory({ tool, task_id, agent_id, input_digest, output_digest, receipt_id: outcome.receipt && outcome.receipt.id, seal: args.seal_trajectory === true });
    return {
      ok: okResult, dispatched: true, result, decision, outcome, trajectory,
      reservation_id: reservationId, warrant_receipt: warrantReceipt,
    };
  }

  return { governedDispatch, trajectories, traces, version: GOVERNED_DISPATCH_VERSION };
}

/** Process-wide dispatcher used by the MCP door. */
export const defaultGovernedDispatcher = createGovernedDispatcher();
export const governedDispatch = (input) => defaultGovernedDispatcher.governedDispatch(input);
