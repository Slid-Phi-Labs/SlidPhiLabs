/** AgentHQ control-tower handler tests. Dual license: AGPL-3.0-or-later OR Commercial. */
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import hqHandler, { validateSettings } from "./hq.js";

function mockRes() {
  return {
    statusCode: 200, headers: {},
    setHeader(k, v) { this.headers[String(k).toLowerCase()] = v; },
    end(body) { this.body = String(body); try { this.json = JSON.parse(this.body); } catch { this.json = null; } },
  };
}
const req = (over = {}) => ({ method: "POST", query: {}, body: {}, headers: {}, url: "/api/hq", ...over });

function seed(store, slug, settings = {}) {
  fs.mkdirSync(path.join(store, "hq"), { recursive: true });
  const rec = {
    slug, email: "o@x.co", status: "active",
    managementToken: crypto.randomBytes(32).toString("hex"),
    settings: { displayName: slug, alertEmail: "", dailyCapCents: 0, webhookUrl: "", psiEnabled: false, ...settings },
    stripeSession: "cs_test_tower", created: "2026-12-01T00:00:00.000Z", updated: "2026-12-01T00:00:00.000Z",
  };
  fs.writeFileSync(path.join(store, "hq", `${slug}.json`), JSON.stringify(rec));
  return rec;
}

test("validateSettings accepts killAll boolean only", () => {
  assert.equal(validateSettings({ killAll: true }).settings.killAll, true);
  assert.equal(validateSettings({ killAll: "yes" }).ok, false);
});

test("tower actions require owner Bearer (401 unauthenticated)", async () => {
  process.env.HQ_STORE_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "hq-tower-"));
  seed(process.env.HQ_STORE_DIR, "tower-hq");
  const res = mockRes();
  await hqHandler(req({ body: { action: "agents_list", name: "tower-hq" } }), res);
  assert.equal(res.statusCode, 401);
});

test("agent register -> spend-tier run awaits approval -> approve queues; kill blocks submit", async () => {
  process.env.HQ_STORE_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "hq-tower2-"));
  const rec = seed(process.env.HQ_STORE_DIR, "tower-hq");
  const auth = { authorization: `Bearer ${rec.managementToken}` };
  const call = async (body) => {
    const res = mockRes();
    await hqHandler(req({ body, headers: auth }), res);
    return res;
  };
  let res = await call({ action: "agents_register", name: "tower-hq", agent: { agent_id: "bot1", risk_tier: "spend", owner: "o@x.co", budget_cents: 1000 } });
  assert.equal(res.statusCode, 200, res.body);
  assert.equal(res.json.agent.benchhaus_score, 50);

  res = await call({ action: "run_submit", name: "tower-hq", agent_id: "bot1", spec: { agent_id: "bot1", task: "pay" } });
  assert.equal(res.statusCode, 200, res.body);
  assert.equal(res.json.status, "awaiting_approval"); // spend tier never auto-queues
  assert.ok(res.json.approval && res.json.approval.id);
  const approvalId = res.json.approval.id;
  const runId = res.json.run_id;

  res = await call({ action: "run_approve", name: "tower-hq", approval_id: approvalId });
  assert.equal(res.statusCode, 200, res.body);
  assert.equal(res.json.run.status, "queued");

  res = await call({ action: "run_kill", name: "tower-hq", run_id: runId });
  assert.equal(res.json.run.status, "killed");

  res = await call({ action: "agents_kill", name: "tower-hq", agent_id: "bot1" });
  assert.equal(res.json.agent.status, "killed");
  res = await call({ action: "run_submit", name: "tower-hq", agent_id: "bot1", spec: { agent_id: "bot1", task: "pay" } });
  assert.equal(res.statusCode, 403);
  assert.equal(res.json.reason, "agent_killed");

  res = await call({ action: "incident_open", name: "tower-hq", incident: { agent_id: "bot1", severity: "critical", summary: "runaway" } });
  assert.equal(res.statusCode, 200, res.body);
  res = await call({ action: "incidents_list", name: "tower-hq", open_only: true });
  assert.equal(res.json.incidents.length, 1);
});

test("run_submit fails closed for missing, unknown, and mismatched agents", async () => {
  process.env.HQ_STORE_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "hq-tower4-"));
  const rec = seed(process.env.HQ_STORE_DIR, "tower-hq");
  const auth = { authorization: `Bearer ${rec.managementToken}` };
  const call = async (body) => {
    const res = mockRes();
    await hqHandler(req({ body, headers: auth }), res);
    return res;
  };

  let res = await call({ action: "run_submit", name: "tower-hq", spec: { task: "pay" } });
  assert.equal(res.statusCode, 400);
  assert.equal(res.json.reason, "agent_id_required");

  res = await call({ action: "run_submit", name: "tower-hq", spec: { agent_id: "ghost", task: "pay" } });
  assert.equal(res.statusCode, 403);
  assert.equal(res.json.reason, "unknown_agent");

  res = await call({
    action: "run_submit", name: "tower-hq", agent_id: "bot1",
    spec: { agent_id: "bot2", task: "pay" },
  });
  assert.equal(res.statusCode, 400);
  assert.equal(res.json.reason, "agent_id_mismatch");
});

test("killAll setting blocks run_submit with 403", async () => {
  process.env.HQ_STORE_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "hq-tower3-"));
  const rec = seed(process.env.HQ_STORE_DIR, "tower-hq", { killAll: true });
  const res = mockRes();
  await hqHandler(req({
    body: { action: "run_submit", name: "tower-hq", spec: { task: "x" } },
    headers: { authorization: `Bearer ${rec.managementToken}` },
  }), res);
  assert.equal(res.statusCode, 403);
  assert.equal(res.json.reason, "kill_all");
});
