/** M8 tests (security review Dec 12, 2026): resource limits —
 * capped request bodies, capped decompress output, child-process
 * concurrency + output cap, capped upstream responses. No network,
 * no real keys; bombs are synthetic (zeros). */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";
import { EventEmitter } from "node:events";
import { Readable } from "node:stream";
import {
  readCappedBody, readCappedBuffer, inflateCapped, gunzipCapped,
  brotliCapped, readCappedFile, withChildSlot, readCappedResponse,
  readCappedText, DECOMPRESS_CAP_BYTES,
} from "./lib/resource-limits.mjs";
import { tg8Compress, tg8Decompress } from "./lib/ofa/tg8.mjs";

class FakeReq extends EventEmitter {
  constructor(chunks) {
    super();
    this.body = undefined;
    this.headers = {};
    this._chunks = chunks;
    this.destroyed = false;
  }
  destroy() { this.destroyed = true; this.emit("close"); }
  flow() {
    for (const c of this._chunks) this.emit("data", c);
    this.emit("end");
  }
}

test("M8: capped body — small stream passes, oversized stream is refused early and the stream is destroyed", async () => {
  const small = new FakeReq([Buffer.from("hello")]);
  const p1 = readCappedBuffer(small, 1024);
  small.flow();
  assert.equal((await p1).toString(), "hello");

  const big = new FakeReq([Buffer.alloc(600, 1), Buffer.alloc(600, 2), Buffer.alloc(600, 3)]);
  const p2 = readCappedBuffer(big, 1024);
  big.flow();
  await assert.rejects(p2, (e) => e.code === "body_too_large" && e.status === 413);
  assert.equal(big.destroyed, true, "stream must be destroyed on excess, not drained");

  // Pre-parsed and Buffer bodies honor the same cap.
  assert.deepEqual(await readCappedBody({ body: { a: 1 } }, { maxBytes: 10 }), { kind: "json", value: { a: 1 } });
  await assert.rejects(readCappedBuffer({ body: Buffer.alloc(100) }, 10), /body_too_large/);
  assert.deepEqual(await readCappedBody({ body: Buffer.from("x") }, { maxBytes: 10 }), { kind: "bin", value: Buffer.from("x") });
});

test("M8: decompress caps — bombs refused, legitimate payloads pass", () => {
  const zeros = Buffer.alloc(DECOMPRESS_CAP_BYTES + 1024, 0);
  const deflated = zlib.deflateSync(zeros);
  assert.ok(deflated.length < 100_000, "bomb compresses small");
  assert.throws(() => inflateCapped(deflated), (e) => e.code === "decompress_output_too_large");
  assert.throws(() => gunzipCapped(zlib.gzipSync(zeros)), (e) => e.code === "decompress_output_too_large");
  assert.throws(() => brotliCapped(zlib.brotliCompressSync(zeros)), (e) => e.code === "decompress_output_too_large");
  const small = Buffer.from("hello world");
  assert.equal(inflateCapped(zlib.deflateSync(small)).toString(), "hello world");
  assert.equal(gunzipCapped(zlib.gzipSync(small)).toString(), "hello world");
  assert.equal(brotliCapped(zlib.brotliCompressSync(small)).toString(), "hello world");
});

test("M8: tg8 declared zero-run length cannot force a huge allocation; round-trip still works", () => {
  const data = Buffer.concat([Buffer.alloc(5000, 0), Buffer.from("abc")]);
  const packed = tg8Compress(data);
  assert.ok(Buffer.from(tg8Decompress(packed)).equals(data));
  // Forge a tg8 blob whose zero-run header declares 1 GiB.
  const forged = Buffer.from(packed);
  forged.writeUInt32LE(1024 * 1024 * 1024, 14); // flags(1) + T_ZERO(1) + len at payload offset 1 -> blob offset 14
  assert.throws(() => tg8Decompress(forged), /decompress_output_too_large/);
});

test("M8: child gate — at most `limit` children run concurrently; queue drains in order", async () => {
  let active = 0;
  let maxActive = 0;
  const order = [];
  const task = (i) => withChildSlot(async () => {
    active += 1;
    maxActive = Math.max(maxActive, active);
    await new Promise((r) => setTimeout(r, 30));
    active -= 1;
    order.push(i);
    return i;
  }, { limit: 2 });
  const results = await Promise.all([0, 1, 2, 3, 4].map(task));
  assert.deepEqual(results, [0, 1, 2, 3, 4]);
  assert.equal(maxActive, 2, `max concurrency was ${maxActive}, limit is 2`);
  assert.deepEqual(order, [0, 1, 2, 3, 4]);
});

test("M8: child output files are stat-checked before reading", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "m8-out-"));
  const big = path.join(dir, "big.bin");
  const small = path.join(dir, "small.bin");
  fs.writeFileSync(big, Buffer.alloc(1024, 1));
  fs.writeFileSync(small, Buffer.from("ok"));
  await assert.rejects(readCappedFile(big, { maxBytes: 100 }), (e) => e.code === "child_output_too_large");
  assert.equal((await readCappedFile(small, { maxBytes: 100 })).toString(), "ok");
});

function fakeResponse(chunks, { stream = true } = {}) {
  let cancelled = false;
  return {
    response: {
      headers: new Map(),
      body: stream ? {
        getReader: () => {
          let i = 0;
          return {
            read: async () => (i < chunks.length ? { done: false, value: chunks[i++] } : { done: true, value: undefined }),
            cancel: async () => { cancelled = true; },
          };
        },
      } : null,
      arrayBuffer: async () => Buffer.concat(chunks),
    },
    wasCancelled: () => cancelled,
  };
}

test("M8: upstream responses are streamed with a cap and aborted past it", async () => {
  const { response, wasCancelled } = fakeResponse([Buffer.alloc(600, 1), Buffer.alloc(600, 2)]);
  const over = await readCappedResponse(response, 1000);
  assert.equal(over.ok, false);
  assert.equal(over.reason, "response_too_large");
  assert.equal(wasCancelled(), true, "reader must be cancelled, not drained");

  const okResp = fakeResponse([Buffer.from("hello"), Buffer.from(" world")]);
  const ok = await readCappedResponse(okResp.response, 1000);
  assert.equal(ok.ok, true);
  assert.equal(ok.body.toString(), "hello world");
  assert.equal((await readCappedText(okResp.response, 1000)).text, "hello world");

  const fallback = fakeResponse([Buffer.alloc(2000, 1)], { stream: false });
  const overFallback = await readCappedResponse(fallback.response, 1000);
  assert.equal(overFallback.ok, false);
});

test("M8: handler-level — an oversized POST to /api/compress answers 413 (not 400, not a crash)", async () => {
  process.env.X402_CLAIM_SECRET = process.env.X402_CLAIM_SECRET || "test-claim-secret-m8";
  const handler = (await import("./compress.js")).default;
  const chunks = Array.from({ length: 33 }, () => Buffer.alloc(1024 * 1024, 7));
  const req = Readable.from(chunks);
  req.method = "POST";
  req.url = "/api/compress";
  req.headers = { "x-api-key": "test-key-123456", "content-type": "application/octet-stream" };
  req.body = undefined;
  let status = 0;
  let body = "";
  const res = {
    statusCode: 200,
    headers: {},
    setHeader(k, v) { this.headers[String(k).toLowerCase()] = String(v); },
    end(d) { if (d !== undefined) body += String(d); },
  };
  await handler(req, res);
  status = res.statusCode;
  assert.equal(status, 413, `expected 413, got ${status}: ${body.slice(0, 200)}`);
  assert.match(body, /body_too_large/);
});
