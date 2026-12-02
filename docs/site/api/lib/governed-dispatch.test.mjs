import { test } from "node:test";
import assert from "node:assert/strict";
import { createGovernedDispatcher } from "./governed-dispatch.mjs";
import { createOutcomeLedger, storeErrorEnvelope, STORE_WRITE_FAILED } from "./outcome-ledger.mjs";

const warrantOk = { id: "w1", actions: ["invoke"], allow_hosts: ["*"], remaining_usd: 5 };

function dispatcher(over = {}) {
  const calls = { dispatched: 0, reserved: 0, receipts: 0, released: 0 };
  const ledger = createOutcomeLedger();
  const d = createGovernedDispatcher({
    ledger,
    secret: "test-secret-123",
    verifyWarrant: over.verifyWarrant || (() => ({ ok: true, warrant: warrantOk })),
    reserveWarrant: over.reserveWarrant || (() => { calls.reserved++; return { ok: true, reservation: { id: "rsv_1" } }; }),
    releaseReservation: () => { calls.released++; return { ok: true }; },
    fileReceipt: () => { calls.receipts++; return { ok: true, receipt: { id: "rc_1" } }; },
    ...(over.ledger ? { ledger: over.ledger } : {}),
  });
  return { d, calls, ledger: over.ledger || ledger };
}

const baseArgs = { task_id: "t1", run_id: "r1", agent_id: "a1", warrant: "tok", q: "x" };

test("governed dispatch: authorize -> reserve -> dispatch -> receipt -> trajectory + outcome pass", async () => {
  const { d, calls, ledger } = dispatcher();
  const out = await d.governedDispatch({
    tool: "attest-notarize", args: baseArgs, usd: 0.01, host: "spl-agentrider.fly.dev",
    requireWarrant: true,
    dispatch: async () => { calls.dispatched++; return { ok: true, stamped: true }; },
  });
  assert.equal(out.ok, true);
  assert.equal(out.dispatched, true);
  assert.equal(out.decision.decision, "allow");
  assert.equal(calls.reserved, 1);
  assert.equal(calls.receipts, 1);
  assert.equal(out.trajectory.ok, true);
  assert.equal(out.trajectory.steps, 1);
  assert.equal(out.outcome.saved, true);
  assert.equal(out.outcome.receipt.verdict, "pass");
  assert.equal(ledger.list().receipts.length, 1);
});

test("invalid warrant denies BEFORE dispatch and still files refused outcome", async () => {
  const { d, calls, ledger } = dispatcher({
    verifyWarrant: () => ({ ok: false, reason: "usd_exhausted", warrant: warrantOk }),
  });
  const out = await d.governedDispatch({
    tool: "attest-notarize", args: baseArgs, usd: 0.01, requireWarrant: true,
    dispatch: async () => { calls.dispatched++; return { ok: true }; },
  });
  assert.equal(out.dispatched, false);
  assert.equal(calls.dispatched, 0);
  assert.equal(calls.reserved, 0);
  assert.equal(out.error, "usd_exhausted");
  assert.equal(out.outcome.receipt.verdict, "refused");
  assert.equal(ledger.list().receipts.length, 1);
});

test("missing warrant for a governed toll call fails closed", async () => {
  const { d, calls } = dispatcher();
  const out = await d.governedDispatch({
    tool: "cuni-proof", args: { task_id: "t2" }, usd: 0.1, requireWarrant: true,
    dispatch: async () => { calls.dispatched++; return { ok: true }; },
  });
  assert.equal(out.dispatched, false);
  assert.equal(calls.dispatched, 0);
  assert.equal(out.error, "missing_warrant");
});

test("dispatch error releases reservation and files error outcome", async () => {
  const { d, calls } = dispatcher();
  const out = await d.governedDispatch({
    tool: "attest-notarize", args: baseArgs, usd: 0.01,
    dispatch: async () => { throw new Error("upstream_down"); },
  });
  assert.equal(out.ok, false);
  assert.equal(out.error, "upstream_down");
  assert.equal(calls.released, 1);
  assert.equal(out.outcome.receipt.verdict, "error");
});

test("loop breaker aborts the third identical governed call before dispatch", async () => {
  const { d, calls } = dispatcher();
  const run = () => d.governedDispatch({
    tool: "attest-notarize", args: { ...baseArgs, task_id: "loop-task" }, usd: 0.01,
    dispatch: async () => { calls.dispatched++; return { ok: true, fixed: 1 }; },
  });
  assert.equal((await run()).dispatched, true);
  assert.equal((await run()).dispatched, true);
  const third = await run();
  assert.equal(third.dispatched, false);
  assert.equal(third.error, "loop_detected");
  assert.equal(calls.dispatched, 2);
});

test("outcome store failure is visible and never reported saved", async () => {
  const failingStore = {
    append: () => storeErrorEnvelope(STORE_WRITE_FAILED, "disk_full"),
    list: () => ({ ok: true, rows: [] }),
  };
  const badLedger = createOutcomeLedger({ store: failingStore });
  const { d } = dispatcher({ ledger: badLedger });
  const out = await d.governedDispatch({
    tool: "attest-notarize", args: baseArgs, usd: 0.01,
    dispatch: async () => ({ ok: true }),
  });
  assert.equal(out.dispatched, true);
  assert.equal(out.outcome.saved, false);
  assert.equal(out.outcome.error, "store_write_failed");
  assert.match(out.outcome.display, /NOT saved/);
});
