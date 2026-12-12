import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openEnvelope } from "./chamber-seal.mjs";
import { pass } from "./one.mjs";

process.env.WARRANT_DIR = mkdtempSync(join(tmpdir(), "one-warrant-"));
process.env.WARRANT_SECRET = "0123456789abcdef0123456789abcdef";

test("one pass carries a smaller exact buffer", async () => {
  const result = await pass({ agent_id: "one-text", query: "slid" });
  assert.equal(result.ok, true);
  assert.equal(result.rider.agent_id, "one-text");
  assert.ok(result.carried.bytes < result.raw.bytes);
  assert.equal(result.exactness.ok, true);
  assert.equal(result.chamber.opened, true);
  assert.equal(result.payments.type, "warrant");
  assert.ok(result.seats.filter((s) => s.ok).length >= 3);
  assert.ok(result.psi.o.includes(result.carried.name));
  const opened = openEnvelope(result.envelope, {
    keyHex: result.keys.keyHex,
    keyHex2: result.keys.keyHex2,
  });
  assert.equal(opened.ok, true);
  assert.equal(opened.obj.method, result.carried.name);
  assert.equal(opened.obj.raw_sha256, result.raw.sha256);
  assert.equal(opened.obj.keyHex, undefined);
});

test("zeros take the fill seat", async () => {
  const result = await pass({ agent_id: "one-zeros", body: Buffer.alloc(10_000) });
  assert.equal(result.ok, true);
  const fill = result.seats.find((s) => s.name === "fill");
  assert.equal(fill.ok, true);
  assert.ok(result.carried.bytes < 64);
});

test("json keys round-trip when the body is json", async () => {
  const body = JSON.stringify({ a: 1, b: "slid phi" });
  const result = await pass({ agent_id: "one-json", body });
  assert.equal(result.ok, true);
  const jk = result.seats.find((s) => s.name === "jk01");
  assert.equal(jk.ok, true);
});

test("a missing agent id runs as one", async () => {
  const result = await pass({ body: Buffer.from("abcdef") });
  assert.equal(result.ok, true);
  assert.equal(result.rider.agent_id, "one");
});
