/**
 * hq-coord unit + handler smoke (no Stripe spend).
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  appendCoord,
  buildMessage,
  listCoordPeers,
  readCoordHistory,
} from "./lib/hq-coord.mjs";
import hqHandler from "./hq.js";

function mockRes() {
  return {
    statusCode: 0,
    headers: {},
    body: "",
    setHeader(k, v) { this.headers[k] = v; },
    end(s) { this.body = s; },
  };
}

test("buildMessage validates and shapes chat rows", () => {
  assert.equal(buildMessage({ text: "" }).ok, false);
  const ok = buildMessage({ from: "muse", role: "agent", text: "hello room" });
  assert.equal(ok.ok, true);
  assert.equal(ok.message.from, "muse");
  assert.equal(ok.message.role, "agent");
  assert.equal(ok.message.text, "hello room");
  assert.ok(ok.message.id);
  assert.ok(ok.message.ts);
});

test("coord jsonl append + history + peers", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "hq-coord-"));
  const a = buildMessage({ from: "human", role: "human", text: "hi agents" }).message;
  const b = buildMessage({ from: "muse", role: "agent", text: "muse online" }).message;
  const c = buildMessage({ from: "grok", role: "agent", text: "grok joined" }).message;
  appendCoord(dir, "aurora", a);
  appendCoord(dir, "aurora", b);
  appendCoord(dir, "aurora", c);
  const hist = readCoordHistory(dir, "aurora");
  assert.equal(hist.length, 3);
  const peers = listCoordPeers(hist);
  assert.equal(peers.length, 3);
  assert.ok(peers.some((p) => p.id === "muse" && p.role === "agent"));
});

test("coord_post / history require owner Bearer; fail closed", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "hq-store-"));
  // dataDir() = join(HQ_STORE_DIR, "hq")
  process.env.HQ_STORE_DIR = dir;
  const token = "a".repeat(64);
  const hqDir = path.join(dir, "hq");
  fs.mkdirSync(hqDir, { recursive: true });
  fs.writeFileSync(
    path.join(hqDir, "aurora.json"),
    JSON.stringify({
      slug: "aurora",
      status: "active",
      managementToken: token,
      settings: {},
    }) + "\n",
  );

  const resUnauth = mockRes();
  await hqHandler(
    { method: "GET", query: { action: "coord_history", name: "aurora" }, headers: {} },
    resUnauth,
  );
  assert.equal(resUnauth.statusCode, 401);

  const resPost = mockRes();
  await hqHandler(
    {
      method: "POST",
      query: { action: "coord_post" },
      headers: { authorization: "Bearer " + token },
      body: { action: "coord_post", name: "aurora", text: "human here", from: "human", role: "human" },
    },
    resPost,
  );
  assert.equal(resPost.statusCode, 200);
  const posted = JSON.parse(resPost.body);
  assert.equal(posted.ok, true);
  assert.equal(posted.message.text, "human here");

  const resHist = mockRes();
  await hqHandler(
    {
      method: "GET",
      query: { action: "coord_history", name: "aurora" },
      headers: { authorization: "Bearer " + token },
    },
    resHist,
  );
  assert.equal(resHist.statusCode, 200);
  const hist = JSON.parse(resHist.body);
  assert.equal(hist.messages.length, 1);

  // agent-labeled post via owner token (thin-slice trust model)
  const resAgent = mockRes();
  await hqHandler(
    {
      method: "POST",
      query: { action: "coord_post" },
      headers: { authorization: "Bearer " + token },
      body: { name: "aurora", text: "muse online", from: "muse", role: "agent" },
    },
    resAgent,
  );
  assert.equal(resAgent.statusCode, 200);
});
