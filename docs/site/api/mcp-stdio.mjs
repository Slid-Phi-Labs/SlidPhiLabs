/**
 * stdio MCP for the IDE. Same tools as the hosted /mcp handler.
 * stdout is protocol only. Logs go to stderr.
 */
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
process.chdir(root);
if (!process.env.WARRANT_DIR) {
  process.env.WARRANT_DIR = join(root, "data", "warrant");
}

const { TOOLS, callTool } = await import("./mcp.js");

const NAME_OK = /^[A-Za-z0-9_-]+$/;
const tools = TOOLS.filter((tool) => {
  if (tool && typeof tool.name === "string" && NAME_OK.test(tool.name)) return true;
  process.stderr.write(`skip tool ${tool && tool.name}\n`);
  return false;
});

const LATEST = "2025-11-25";
const SUPPORTED = new Set(["2024-11-05", "2025-03-26", "2025-11-25"]);

function reply(id, result) {
  return { jsonrpc: "2.0", id: id ?? null, result };
}
function fail(id, code, message) {
  return { jsonrpc: "2.0", id: id ?? null, error: { code, message } };
}

async function handle(msg) {
  const id = msg && Object.prototype.hasOwnProperty.call(msg, "id") ? msg.id : undefined;
  const method = msg && msg.method;
  const params = (msg && msg.params) || {};
  if (id === undefined && method) return null;
  if (method === "initialize") {
    const asked = String(params.protocolVersion || "");
    return reply(id, {
      protocolVersion: SUPPORTED.has(asked) ? asked : LATEST,
      serverInfo: { name: "slid-phi-labs", version: "1.24.0" },
      capabilities: { tools: { listChanged: false } },
    });
  }
  if (method === "ping") return reply(id, {});
  if (method === "tools/list" || method === "list_tools") return reply(id, { tools });
  if (method === "tools/call" || method === "call_tool") {
    try {
      const result = await callTool(params.name || params.tool, params.arguments || params.args || {}, null);
      const text = JSON.stringify(result, null, 2);
      return reply(id, {
        content: [{ type: "text", text }],
        structuredContent: result && typeof result === "object" ? result : { value: result },
      });
    } catch (e) {
      return fail(id, -32000, String((e && e.message) || e));
    }
  }
  return fail(id, -32601, "Method not found: " + method);
}

function send(obj) {
  if (!obj) return;
  process.stdout.write(JSON.stringify(obj) + "\n");
}

let buf = Buffer.alloc(0);
process.stdin.on("data", (chunk) => {
  buf = Buffer.concat([buf, chunk]);
  for (;;) {
    if (buf.length >= 15 && buf.slice(0, 15).toString("ascii").toLowerCase() === "content-length:") {
      const headerEnd = buf.indexOf("\r\n\r\n");
      if (headerEnd < 0) return;
      const header = buf.slice(0, headerEnd).toString("ascii");
      const match = /content-length:\s*(\d+)/i.exec(header);
      if (!match) {
        buf = buf.slice(headerEnd + 4);
        continue;
      }
      const len = Number(match[1]);
      const start = headerEnd + 4;
      if (buf.length < start + len) return;
      const body = buf.slice(start, start + len).toString("utf8");
      buf = buf.slice(start + len);
      dispatch(body);
      continue;
    }
    const nl = buf.indexOf(0x0a);
    if (nl < 0) return;
    const line = buf.slice(0, nl).toString("utf8").replace(/\r$/, "").trim();
    buf = buf.slice(nl + 1);
    if (line) dispatch(line);
  }
});

function dispatch(line) {
  let msg;
  try {
    msg = JSON.parse(line);
  } catch (e) {
    send(fail(null, -32700, "Parse error"));
    return;
  }
  const batch = Array.isArray(msg) ? msg : [msg];
  for (const one of batch) {
    Promise.resolve(handle(one))
      .then((out) => send(out))
      .catch((e) => send(fail(one && one.id, -32603, String((e && e.message) || e))));
  }
}

process.stdin.on("error", (e) => {
  process.stderr.write(String(e && e.message || e) + "\n");
});
