/**
 * ArN Workspace local server - zero-dependency, local only. DO NOT DEPLOY.
 * Run:  node docs/site/arn-workspace/server.mjs   (from SlidPhiLabs root)
 * Then: http://localhost:4173/
 */
import http from "node:http";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createWorkspace } from "./state.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.ARN_PORT || 4173);
const ws = createWorkspace();

const FILES = {
  "/": ["index.html", "text/html; charset=utf-8"],
  "/index.html": ["index.html", "text/html; charset=utf-8"],
  "/styles.css": ["styles.css", "text/css; charset=utf-8"],
  "/app.js": ["app.js", "text/javascript; charset=utf-8"],
};

function sendJson(res, code, obj) {
  res.writeHead(code, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  res.end(JSON.stringify(obj));
}

function readBody(req) {
  return new Promise((resolve) => {
    let data = "";
    req.on("data", (c) => { data += c; if (data.length > 65536) req.destroy(); });
    req.on("end", () => { try { resolve(JSON.parse(data || "{}")); } catch { resolve(null); } });
    req.on("error", () => resolve(null));
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || "/", "http://localhost");
  try {
    if (url.pathname === "/api/health" && req.method === "GET") {
      const s = ws.snapshot();
      return sendJson(res, 200, { ok: true, version: s.version, owners_ok: s.ownerChecks.every((c) => c.ok), schemas: s.schemas.length });
    }
    if (url.pathname === "/api/state" && req.method === "GET") return sendJson(res, 200, { ok: true, state: ws.snapshot() });
    if (url.pathname === "/api/decide" && req.method === "POST") {
      const b = await readBody(req);
      if (!b || typeof b.id !== "string" || !["approved", "rejected"].includes(b.decision)) return sendJson(res, 400, { ok: false, reason: "bad_request" });
      const r = ws.decideApproval(b.id, b.decision, "owner");
      return sendJson(res, r.ok ? 200 : 409, { ...r, state: ws.snapshot() });
    }
    if (url.pathname === "/api/kill" && req.method === "POST") {
      const b = await readBody(req);
      if (!b || typeof b.run_id !== "string") return sendJson(res, 400, { ok: false, reason: "bad_request" });
      const r = ws.killRun(b.run_id);
      return sendJson(res, r.ok ? 200 : 409, { ...r, state: ws.snapshot() });
    }
    if (url.pathname === "/api/leg" && req.method === "POST") {
      const b = await readBody(req);
      if (!b || typeof b.leg_id !== "string") return sendJson(res, 400, { ok: false, reason: "bad_request" });
      const r = ws.toggleLeg(b.leg_id);
      return sendJson(res, r.ok ? 200 : 404, { ...r, state: ws.snapshot() });
    }
    const file = FILES[url.pathname];
    if (file && req.method === "GET") {
      res.writeHead(200, { "content-type": file[1], "cache-control": "no-store" });
      return res.end(readFileSync(path.join(__dirname, file[0])));
    }
    return sendJson(res, 404, { ok: false, reason: "not_found" });
  } catch (err) {
    return sendJson(res, 500, { ok: false, reason: "server_error", detail: String(err && err.message || err) });
  }
});

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  server.listen(PORT, "127.0.0.1", () => {
    console.log(`ArN Workspace (demo, local only) http://localhost:${PORT}/`);
  });
}
export { server, ws };
