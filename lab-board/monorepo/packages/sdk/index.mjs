import { randomUUID } from "node:crypto";

/**
 * @slidphi/sdk — lab identity, CuNi silent-error rules, Warrant verify client,
 * and Streamable-HTTP MCP client. Facade modules stay free of I/O except the
 * explicit HTTP helpers below (Warrant + MCP), which take an optional fetch.
 *
 * @typedef {Object} IdentityToken
 * @property {string} body Base64url JSON claims (`agent_id`, `exp`, `alg`).
 * @property {string} sig Base64url Ed25519 signature over `body`.
 * @property {string} public_key Base64url SPKI DER public key.
 *
 * @typedef {Object} VerifyResult
 * @property {boolean} ok Whether signature and expiry checks passed.
 * @property {Object} [claims] Decoded claims when `ok` is true.
 * @property {string} [reason] `bad_signature` or `expired` when not ok.
 *
 * @typedef {Object} SilentFinding
 * @property {string} rule Rule id, e.g. `money-float`.
 * @property {string} detail Human-readable explanation of the finding.
 *
 * @typedef {Object} CallReceipt
 * @property {string} correlation_id Caller-supplied or generated id.
 * @property {string} fn Logical operation name supplied by the caller.
 * @property {boolean} ok Whether the wrapped call returned normally.
 * @property {number} duration_ms Wall time for the wrapped call.
 * @property {string} [error] Error message when `ok` is false. Arguments,
 * tokens, and source text are never copied into a receipt.
 */

export { issueIdentity, verifyIdentity } from "../../../identity/ed25519.mjs";
export { silentErrors } from "../../../cuni/silent-rules.mjs";

/** Default public hosts used by the HTTP helpers. */
export const DEFAULT_SITE = "https://www.slidphilabs.com";
export const DEFAULT_MCP = "https://www.slidphilabs.com/mcp";
export const DEFAULT_WARRANT_VERIFY = "https://www.slidphilabs.com/api/warrant/verify";

/**
 * Typed SDK failure. `code` is a stable machine string; `details` is optional.
 */
export class SdkError extends Error {
  /**
   * @param {string} code Stable reason code (e.g. `missing_warrant`, `mcp_http_502`).
   * @param {string} [message]
   * @param {Object} [details]
   */
  constructor(code, message = code, details = undefined) {
    super(message);
    this.name = "SdkError";
    this.code = String(code || "sdk_error");
    if (details !== undefined) this.details = details;
  }
}

/**
 * Wrap one synchronous SDK call with a caller-owned observability receipt.
 * The SDK stays silent by default: nothing is logged unless `onReceipt`
 * is supplied, and receipts never contain arguments, tokens, or source.
 *
 * @param {string} name Logical operation name, e.g. `verifyIdentity`.
 * @param {() => any} fn Synchronous call to execute exactly once.
 * @param {Object} [options]
 * @param {string} [options.correlation_id] Correlation id to stamp; a
 * random UUID is generated when omitted.
 * @param {(receipt: CallReceipt) => void} [options.onReceipt] Optional sink.
 * @returns {{ value: any, receipt: CallReceipt }} The call value + receipt.
 */
export function observeCall(name, fn, options = {}) {
  if (typeof name !== "string" || name.length === 0) {
    throw new TypeError("observeCall: name must be a non-empty string");
  }
  if (typeof fn !== "function") {
    throw new TypeError("observeCall: fn must be a function");
  }
  const correlation_id = options.correlation_id || randomUUID();
  const started = performance.now();
  const finish = (receipt) => {
    if (typeof options.onReceipt === "function") options.onReceipt(receipt);
    return receipt;
  };
  try {
    const value = fn();
    const receipt = finish({
      correlation_id,
      fn: name,
      ok: true,
      duration_ms: Math.round((performance.now() - started) * 1000) / 1000,
    });
    return { value, receipt };
  } catch (error) {
    finish({
      correlation_id,
      fn: name,
      ok: false,
      duration_ms: Math.round((performance.now() - started) * 1000) / 1000,
      error: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }
}

/**
 * Verify a Warrant token against the lab HTTP door (pre-spend gate).
 * Read-only; never mints or mutates warrants. Pass `fetchImpl` in tests.
 *
 * @param {Object} input
 * @param {string} input.warrant Warrant token string.
 * @param {string} [input.host] Hostname the job will call.
 * @param {string} [input.action] Action name the job will perform.
 * @param {number} [input.usd] Expected USD cost (pre-spend check).
 * @param {string} [input.verifyUrl] Override verify endpoint.
 * @param {typeof fetch} [input.fetchImpl]
 * @returns {Promise<{ ok: boolean, valid?: boolean, reason?: string, warrant?: object, raw?: object }>}
 */
export async function warrantVerify(input = {}) {
  const warrant = input.warrant == null ? "" : String(input.warrant).trim();
  if (!warrant) {
    return { ok: false, valid: false, reason: "missing_warrant" };
  }
  const verifyUrl = String(input.verifyUrl || DEFAULT_WARRANT_VERIFY).trim();
  const fetchImpl = input.fetchImpl || globalThis.fetch;
  if (typeof fetchImpl !== "function") {
    throw new SdkError("fetch_unavailable", "warrantVerify needs fetch");
  }
  const body = { warrant };
  if (input.host != null) body.host = String(input.host);
  if (input.action != null) body.action = String(input.action);
  if (input.usd !== undefined && input.usd !== null) body.usd = Number(input.usd);
  const ctrl = typeof AbortController === "function" ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), 8000) : null;
  try {
    const res = await fetchImpl(verifyUrl, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify(body),
      signal: ctrl?.signal,
    });
    const raw = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        valid: false,
        reason: raw.reason || `warrant_http_${res.status}`,
        raw,
      };
    }
    const valid = raw.valid === true || raw.ok === true;
    return {
      ok: valid,
      valid,
      reason: valid ? undefined : raw.reason || "invalid_warrant",
      warrant: raw.warrant || raw.record || undefined,
      raw,
    };
  } catch (e) {
    const reason = e?.name === "AbortError" ? "warrant_timeout" : "warrant_unreachable";
    return { ok: false, valid: false, reason };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * JSON-RPC tools/list against a Streamable-HTTP MCP endpoint.
 *
 * @param {Object} [opts]
 * @param {string} [opts.endpoint] MCP URL (default www /mcp).
 * @param {typeof fetch} [opts.fetchImpl]
 * @param {string} [opts.authorization] Optional Bearer / agent key.
 * @returns {Promise<{ ok: true, tools: object[] } | { ok: false, reason: string, raw?: any }>}
 */
export async function mcpListTools(opts = {}) {
  return mcpRpc("tools/list", {}, opts);
}

/**
 * JSON-RPC tools/call against a Streamable-HTTP MCP endpoint.
 *
 * @param {Object} input
 * @param {string} input.name Tool name (e.g. `spl_discover`).
 * @param {Object} [input.arguments] Tool arguments object.
 * @param {string} [input.endpoint]
 * @param {typeof fetch} [input.fetchImpl]
 * @param {string} [input.authorization]
 * @returns {Promise<{ ok: true, result: any } | { ok: false, reason: string, raw?: any }>}
 */
export async function mcpCall(input = {}) {
  const name = input.name == null ? "" : String(input.name).trim();
  if (!name) throw new SdkError("missing_tool", "mcpCall requires name");
  const args = input.arguments && typeof input.arguments === "object" ? input.arguments : {};
  return mcpRpc("tools/call", { name, arguments: args }, input);
}

/**
 * @param {string} method
 * @param {Object} params
 * @param {Object} opts
 */
async function mcpRpc(method, params, opts = {}) {
  const endpoint = String(opts.endpoint || DEFAULT_MCP).trim();
  const fetchImpl = opts.fetchImpl || globalThis.fetch;
  if (typeof fetchImpl !== "function") {
    throw new SdkError("fetch_unavailable", "MCP client needs fetch");
  }
  const headers = {
    "content-type": "application/json",
    accept: "application/json, text/event-stream",
  };
  if (opts.authorization) headers.authorization = String(opts.authorization);
  const payload = {
    jsonrpc: "2.0",
    id: randomUUID(),
    method,
    params,
  };
  const ctrl = typeof AbortController === "function" ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), 15000) : null;
  try {
    const res = await fetchImpl(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
      signal: ctrl?.signal,
    });
    const raw = await readMcpBody(res);
    if (!res.ok) {
      return { ok: false, reason: `mcp_http_${res.status}`, raw };
    }
    if (raw && raw.error) {
      return {
        ok: false,
        reason: raw.error.message || raw.error.code || "mcp_error",
        raw,
      };
    }
    if (method === "tools/list") {
      const tools = raw?.result?.tools || raw?.tools || [];
      return { ok: true, tools: Array.isArray(tools) ? tools : [], raw };
    }
    return { ok: true, result: raw?.result ?? raw, raw };
  } catch (e) {
    const reason = e?.name === "AbortError" ? "mcp_timeout" : "mcp_unreachable";
    return { ok: false, reason };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function readMcpBody(res) {
  const ctype = String(res.headers?.get?.("content-type") || "").toLowerCase();
  const text = await res.text();
  if (!text) return {};
  if (ctype.includes("text/event-stream") || text.startsWith("event:") || text.includes("\ndata:")) {
    const lines = text.split(/\r?\n/);
    for (let i = lines.length - 1; i >= 0; i--) {
      const line = lines[i];
      if (line.startsWith("data:")) {
        const chunk = line.slice(5).trim();
        if (!chunk || chunk === "[DONE]") continue;
        try {
          return JSON.parse(chunk);
        } catch {
          /* keep scanning */
        }
      }
    }
  }
  try {
    return JSON.parse(text);
  } catch {
    return { text };
  }
}
