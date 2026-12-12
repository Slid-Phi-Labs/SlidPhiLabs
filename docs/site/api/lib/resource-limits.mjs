/**
 * Resource limits (security review Dec 12, 2026: M8). One shared
 * home for every bound in the review: request-body size, decompress
 * output size, child-process concurrency, child output-file size,
 * and upstream response size. Caps are env-tunable; defaults match
 * the existing outer guards (32 MB bodies, 8 MB expansion cap) so
 * legitimate traffic is unaffected.
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 */
import { inflateSync, gunzipSync, brotliDecompressSync } from "node:zlib";
import { stat, readFile } from "node:fs/promises";

function envInt(name, fallback) {
  const n = Math.floor(Number(process.env[name]));
  return Number.isSafeInteger(n) && n > 0 ? n : fallback;
}

/** Outer body guard, same default as server.mjs (32 MB). */
export function bodyLimitBytes(env = process.env) {
  return envInt("MAX_BODY_BYTES", 32 * 1024 * 1024);
}

/** Decompress output cap for user-controlled data, aligned with
 * specialist.mjs EXPAND_CAP (8 MiB). Authenticated sealed envelopes
 * (chamber-seal, ofa/chamber) use the larger sealed cap below: the
 * bytes are AES-GCM-authenticated, so a bomb there needs the key. */
export const DECOMPRESS_CAP_BYTES = 8_388_608;
export function decompressCapBytes(env = process.env) {
  return envInt("SPL_DECOMPRESS_CAP", DECOMPRESS_CAP_BYTES);
}
export const SEALED_DECOMPRESS_CAP_BYTES = 64 * 1024 * 1024;
export function sealedDecompressCapBytes(env = process.env) {
  return envInt("SPL_SEALED_DECOMPRESS_CAP", SEALED_DECOMPRESS_CAP_BYTES);
}

/** Child-process output-file cap: decode outputs may legitimately
 * expand past the input, so this is generous (64 MB). */
export function childOutputCapBytes(env = process.env) {
  return envInt("SPL_CHILD_OUTPUT_CAP", 64 * 1024 * 1024);
}

/** Max concurrent child processes (engines/pulsar). */
export function childLimit(env = process.env) {
  return envInt("SPL_MAX_CHILD_PROCESSES", 4);
}

export function bodyTooLarge(limit) {
  const e = new Error("body_too_large");
  e.code = "body_too_large";
  e.status = 413;
  e.limit = limit;
  return e;
}

export function outputTooLarge(kind, limit) {
  const e = new Error(kind);
  e.code = kind;
  e.limit = limit;
  return e;
}

/** Read a request body with a hard size cap. Preserves the handler
 * contract: a pre-parsed object body returns {kind:"json"}, a Buffer
 * body or a stream returns {kind:"bin"}. Streams are destroyed the
 * moment the cap is exceeded — no unbounded buffering. */
export async function readCappedBody(req, { maxBytes } = {}) {
  const limit = maxBytes || bodyLimitBytes();
  if (req.body != null && !Buffer.isBuffer(req.body) && typeof req.body === "object") {
    return { kind: "json", value: req.body };
  }
  const buf = await readCappedBuffer(req, limit);
  return { kind: "bin", value: buf };
}

/** Read a request body as a Buffer with a hard size cap. */
export function readCappedBuffer(req, maxBytes) {
  const limit = maxBytes || bodyLimitBytes();
  if (Buffer.isBuffer(req.body)) {
    if (req.body.length > limit) return Promise.reject(bodyTooLarge(limit));
    return Promise.resolve(req.body);
  }
  if (typeof req.body === "string") {
    if (Buffer.byteLength(req.body) > limit) return Promise.reject(bodyTooLarge(limit));
    return Promise.resolve(Buffer.from(req.body));
  }
  if (req.body && typeof req.body === "object") {
    const buf = Buffer.from(JSON.stringify(req.body));
    if (buf.length > limit) return Promise.reject(bodyTooLarge(limit));
    return Promise.resolve(buf);
  }
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let over = false;
    req.on("data", (c) => {
      if (over) return;
      size += c.length;
      if (size > limit) {
        over = true;
        chunks.length = 0;
        if (typeof req.destroy === "function") { try { req.destroy(); } catch { /* already gone */ } }
        reject(bodyTooLarge(limit));
        return;
      }
      chunks.push(c);
    });
    req.on("end", () => { if (!over) resolve(Buffer.concat(chunks)); });
    req.on("error", (e) => { if (!over) reject(e); });
  });
}

/** Capped inflate/gunzip/brotli. zlib's maxOutputLength throws
 * ERR_BUFFER_TOO_LARGE past the cap; normalize that to a named
 * error so callers can answer 413 / fail closed. */
function capped(fn, buf, maxBytes) {
  try {
    return fn(buf, { maxOutputLength: maxBytes });
  } catch (e) {
    if (e && e.code === "ERR_BUFFER_TOO_LARGE") {
      throw outputTooLarge("decompress_output_too_large", maxBytes);
    }
    throw e;
  }
}

export function inflateCapped(buf, { maxBytes } = {}) {
  return capped((b, o) => inflateSync(b, o), Buffer.isBuffer(buf) ? buf : Buffer.from(buf), maxBytes || decompressCapBytes());
}

export function gunzipCapped(buf, { maxBytes } = {}) {
  return capped((b, o) => gunzipSync(b, o), Buffer.isBuffer(buf) ? buf : Buffer.from(buf), maxBytes || decompressCapBytes());
}

export function brotliCapped(buf, { maxBytes } = {}) {
  return capped((b, o) => brotliDecompressSync(b, o), Buffer.isBuffer(buf) ? buf : Buffer.from(buf), maxBytes || decompressCapBytes());
}

/** Read a child-process output file only if it fits the cap.
 * The stat happens before any read, so a runaway binary cannot
 * force an unbounded buffer into memory. */
export async function readCappedFile(file, { maxBytes } = {}) {
  const limit = maxBytes || childOutputCapBytes();
  const st = await stat(file);
  if (st.size > limit) throw outputTooLarge("child_output_too_large", limit);
  return readFile(file);
}

/** FIFO child-process gate. Waiting callers queue; each child
 * holds a slot for its whole exec. No timeout here — execFile's
 * own timeout bounds every child. */
const gates = new Map();
export function childGate(limit) {
  const key = String(limit || childLimit());
  if (!gates.has(key)) gates.set(key, { limit: Number(key), active: 0, queue: [] });
  return gates.get(key);
}

export async function withChildSlot(fn, { limit } = {}) {
  const gate = childGate(limit);
  if (gate.active >= gate.limit) {
    await new Promise((resolve) => gate.queue.push(resolve));
  }
  gate.active += 1;
  try {
    return await fn();
  } finally {
    gate.active -= 1;
    const next = gate.queue.shift();
    if (next) next();
  }
}

/** Read a fetch Response body with a hard cap, streaming when the
 * platform exposes a reader so an oversized upstream cannot force
 * a full download into memory. Returns {ok, body} or
 * {ok:false, reason:"response_too_large"}. */
export async function readCappedResponse(response, maxBytes) {
  const limit = maxBytes || decompressCapBytes();
  const stream = response && response.body;
  if (stream && typeof stream.getReader === "function") {
    const reader = stream.getReader();
    const chunks = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > limit) {
        try { await reader.cancel(); } catch { /* best effort */ }
        return { ok: false, reason: "response_too_large", limit };
      }
      chunks.push(Buffer.from(value));
    }
    return { ok: true, body: Buffer.concat(chunks) };
  }
  const body = Buffer.from(await response.arrayBuffer());
  if (body.length > limit) return { ok: false, reason: "response_too_large", limit };
  return { ok: true, body };
}

/** Capped response text, for JSON upstreams. */
export async function readCappedText(response, maxBytes) {
  const out = await readCappedResponse(response, maxBytes);
  if (!out.ok) return out;
  return { ok: true, text: out.body.toString("utf8") };
}
