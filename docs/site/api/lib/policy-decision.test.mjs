import { test } from "node:test";
import assert from "node:assert/strict";
import { decide, authorizeToolCall } from "./policy-decision.mjs";

const policies = {
  spl_compress: { actions: ["invoke", "compress"], hosts: ["www.slidphilabs.com"], max_usd: 1 },
  spl_pay: { actions: ["spend"], requires_approval: true },
  spl_lab: { actions: ["invoke"], sandbox_only: true },
};

test("allowed: per-tool/action/host/cap allow, dispatch runs only on allow", async () => {
  const d = decide({ subject: { tool: "spl_compress", action: "compress", host: "www.slidphilabs.com", agent_id: "a1" }, usd: 0.5, tool_policies: policies });
  assert.equal(d.decision.decision, "allow");
  let ran = 0;
  const r = await authorizeToolCall({ subject: { tool: "spl_compress", action: "compress" }, tool_policies: policies }, {}, async () => { ran++; return { done: 1 }; });
  assert.equal(r.dispatched, true); assert.equal(ran, 1);
});

test("declined: action/host/cap/kill/sandbox deny; approval gate parks dispatch", async () => {
  assert.equal(decide({ subject: { tool: "spl_compress", action: "spend" }, tool_policies: policies }).decision.reason_code, "action_not_allowed");
  assert.equal(decide({ subject: { tool: "spl_compress", action: "invoke", host: "evil.example" }, tool_policies: policies }).decision.reason_code, "host_not_allowed");
  assert.equal(decide({ subject: { tool: "spl_compress", action: "invoke" }, usd: 5, tool_policies: policies }).decision.reason_code, "usd_exhausted");
  assert.equal(decide({ subject: { tool: "spl_compress", action: "invoke" }, killed: true, tool_policies: policies }).decision.reason_code, "killed");
  assert.equal(decide({ subject: { tool: "spl_lab", action: "invoke" }, tool_policies: policies }).decision.reason_code, "sandbox_required");
  assert.equal(decide({ subject: { tool: "spl_lab", action: "spend" }, sandbox: true, tool_policies: policies }).decision.reason_code, "action_not_allowed");
  assert.equal(decide({ subject: { tool: "spl_any", action: "spend" }, sandbox: true }).decision.reason_code, "sandbox_mutating_blocked");
  let ran = false;
  const parked = await authorizeToolCall({ subject: { tool: "spl_pay", action: "spend" }, tool_policies: policies }, {}, async () => { ran = true; });
  assert.equal(parked.decision.decision, "awaiting_approval"); assert.equal(ran, false);
  assert.equal(decide({ subject: { tool: "spl_pay", action: "spend" }, approved: true, tool_policies: policies }).decision.decision, "allow");
});
