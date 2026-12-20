#!/usr/bin/env node
/**
 * Fly.io host for Slid Phi Labs public site
 * Static files + Vercel-style /api/*.js handlers (default export).
 * Replaces Vercel when that account is DEPLOYMENT_DISABLED.
 */
import http from "http";
import fs from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";
import { attachNca, ncaBindApp, ncaHeaders, ncaReport } from "./lib/nca_infra.mjs";
import { readSiteFile } from "./lib/lab-header.mjs";
const SITE_REDIRECTS = JSON.parse(fs.readFileSync(new URL("./lib/site-redirects.json", import.meta.url), "utf8"));
import { bootRest, fromRest, fromRestGzip } from "./lib/phi_rest.mjs";
import { sweep, realFs } from "./api/lib/log-rotate.mjs";
import { siteRewrite, TOLL_TOOLS, tollUrl } from "./api/lib/call-doors.mjs";
import { assessDestination, sitePqDecisionAsync, sitePqEnabled } from "./api/lib/pq-sentinels-gate.mjs";
import { verifyProtectedCredential } from "./api/lib/rider-credential.mjs";
import { stripSeatHeaders } from "./api/lib/verified-seat.mjs";
import { SECURITY_HEADERS, applySecurityHeaders } from "./api/lib/security-headers.mjs";
import { logInternal } from "./api/lib/http-fail.mjs";
import { isAllowedApiRoute } from "./api/lib/api-route-allowlist.mjs";
import { readCappedBuffer, readCappedResponse } from "./api/lib/resource-limits.mjs";
import { isPublicStaticPath, isDeniedStaticBasename } from "./api/lib/static-allowlist.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = __dirname;
const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.HOST || "0.0.0.0";
ncaBindApp(process.env.FLY_APP_NAME || "slidphilabs");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".yaml": "text/yaml; charset=utf-8",
  ".yml": "text/yaml; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".ico": "image/x-icon",
  ".webmanifest": "application/manifest+json",
  ".map": "application/json",
  ".woff2": "font/woff2",
  ".md": "text/markdown; charset=utf-8",
};

function trustHeaders() {
  // Single source of truth: api/lib/security-headers.mjs (H8).
  return { ...SECURITY_HEADERS };
}

/** Clean URL / rewrite map (mirrors vercel.json essentials) */
const REWRITES = {
  "/": "/index.html",
  "/phone": "/phone.html",
  "/phone/": "/phone.html",
  "/join": "/join.html",
  "/join/": "/join.html",
  "/signup": "/signup.html",
  "/signup/": "/signup.html",
  "/login": "/login.html",
  "/login/": "/login.html",
  "/account": "/account.html",
  "/account/": "/account.html",
  "/welcome": "/welcome.html",
  "/welcome/": "/welcome.html",
  "/join-the-work": "/join.html",
  "/join-the-work/": "/join.html",
  "/humans": "/humans/index.html",
  "/humans/": "/humans/index.html",
  "/agents": "/agents/index.html",
  "/agents/": "/agents/index.html",
  "/access": "/access/index.html",
  "/access/": "/access/index.html",
  "/demos": "/demos.html",
  "/demos/": "/demos.html",
  "/license": "/license.html",
  "/license/": "/license.html",
  "/licensing": "/licensing.html",
  "/licensing/": "/licensing.html",
  "/specialist": "/specialist.html",
  "/specialist/": "/specialist.html",
  "/specialists": "/specialist.html",
  "/specialists/": "/specialist.html",
  "/about": "/about.html",
  "/benchmarks": "/benchmarks.html",
  "/benchmarks/": "/benchmarks.html",
  "/about/": "/about.html",
  "/chamber": "/chamber.html",
  "/railway": "/railway.html",
  "/chamber/": "/chamber.html",
  "/sios": "/sios.html",
  "/sios/": "/sios.html",
  "/si-os": "/sios.html",
  "/si-os/": "/sios.html",
  "/synthetic": "/sios.html",
  "/synthetic/": "/sios.html",
  "/tru8": "/tru8.html",
  "/tru8/": "/tru8.html",
  "/codec": "/tru8.html",
  "/codec/": "/tru8.html",
  "/bench": "/bench/index.html",
  "/bench/": "/bench/index.html",
  "/bench.html": "/bench/index.html",
  "/duos": "/duos.html",
  "/duos/": "/duos.html",
  "/duosurface": "/duos.html",
  "/duosurface/": "/duos.html",
  "/pps": "/pps/index.html",
  "/pps/": "/pps/index.html",
  "/suite": "/pps/index.html",
  "/suite/": "/pps/index.html",
  "/pps/desk": "/pps/index.html",
  "/pps/desk/": "/pps/index.html",
  "/products": "/products.html",
  "/products/": "/products.html",
  "/l33tsaas": "/l33tsaas.html",
  "/l33tsaas/": "/l33tsaas.html",
  "/saas": "/l33tsaas.html",
  "/saas/": "/l33tsaas.html",
  "/npm": "/npm.html",
  "/npm/": "/npm.html",
  "/quikgater": "/quikgater.html",
  "/quikgater/": "/quikgater.html",
  "/fetchgate": "/quikgater.html",
  "/fetchgate/": "/quikgater.html",
  "/x402": "/x402.html",
  "/x402/": "/x402.html",

  "/drverified": "/drverified.html",
  "/drverified/": "/drverified.html",
  "/box": "/box.html",
  "/box/": "/box.html",
  "/try": "/box.html",
  "/try/": "/box.html",
  "/pricing": "/pricing.html",
  "/pricing/": "/pricing.html",
  "/docs": "/docs.html",
  "/docs/": "/docs.html",
  "/lab-pass": "/lab-pass.html",
  "/lab-pass/": "/lab-pass.html",
  "/cuni": "/cuni.html",
  "/cuni/": "/cuni.html",
  "/conductor": "/conductor.html",
  "/conductor/": "/conductor.html",
  "/acp": "/subs/acp/index.html",
  "/acp/": "/subs/acp/index.html",
  "/gitdepot": "/subs/gitdepot/index.html",
  "/gitdepot/": "/subs/gitdepot/index.html",
  "/psi": "/persist.html",
  "/psi/": "/persist.html",
  "/acn": "/acn-protocol/index.html",
  "/acn/": "/acn-protocol/index.html",
  "/consulting": "/consulting.html",
  "/consulting/": "/consulting.html",
  "/contact": "/contact.html",
  "/contact/": "/contact.html",
  "/rider": "/rider.html",
  "/rider/": "/rider.html",
  "/warrant": "/warrant.html",
  "/warrant/": "/warrant.html",
  "/atlas": "/atlas/index.html",
  "/atlas/": "/atlas/index.html",
  "/loops": "/loops/index.html",
  "/loops/": "/loops/index.html",
  "/agent-warrant": "/warrant.html",
  "/agent-warrant/": "/warrant.html",
  "/agentrider": "/rider.html",
  "/agent-rider": "/rider.html",
  "/archive": "/archive.html",
  "/archive/": "/archive.html",
  "/silesia": "/silesia.html",
  "/silesia/": "/silesia.html",
  "/compression-savings": "/compression-savings-estimates.html",
  "/compression-savings/": "/compression-savings-estimates.html",
  "/proof": "/proof.html",
  "/proof/": "/proof.html",
  "/rankings": "/silesia.html",
  "/pcc": "/pcc.html",
  "/pcc/": "/pcc.html",
  "/press": "/press.html",
  "/press/": "/press.html",
  "/news": "/press.html",
  "/news/": "/press.html",
  "/newsroom": "/press.html",
  "/newsroom/": "/press.html",
  "/compare": "/compare.html",
  "/compare/": "/compare.html",
  "/vs": "/compare.html",
  "/trustream": "/trustream.html",
  "/trustream/": "/trustream.html",
  "/agent-logs": "/trustream.html",
  "/agent-logs/": "/trustream.html",
  "/olympiad": "/olympiad.html",
  "/olympiad/": "/olympiad.html",
  "/toys": "/toys.html",
  "/toys/": "/toys.html",
  "/updates": "/updates/index.html",
  "/updates/": "/updates/index.html",
  "/blog": "/blog/index.html",
  "/blog/": "/blog/index.html",
  "/standings": "/standings.html",
  "/standings/": "/standings.html",
  "/stand": "/standings.html",
  "/stand/": "/standings.html",
  "/stand.html": "/standings.html",
  "/codex": "/codex.html",
  "/codex/": "/codex.html",
  "/codex.json": "/lab/DIVINE_CODEX.json",
  "/divine-codex": "/codex.html",
  "/divine-codex/": "/codex.html",
  "/codex/history": "/lab/CODEX_KEY_HISTORY.json",
  "/codex/key": "/lab/CODEX_KEY_HISTORY.json",
  "/codex/release": "/lab/CODEX_RELEASE.md",
  "/the-word": "/lab/THE_CODEX_IS_THE_WORD.md",
  "/essence": "/lab/ESSENCE_EIGHTH_FOREVER.json",
  "/essence/": "/lab/ESSENCE_EIGHTH_FOREVER.json",
  "/essence/eighth": "/lab/ESSENCE_EIGHTH_FOREVER.json",
  "/grace": "/lab/ESSENCE_GUIDE_HUMANITY.json",
  "/web": "/web.html",
  "/web/": "/web.html",

  "/ideas": "/ideas.html",
  "/ideas/": "/ideas.html",
  "/datacenters": "/datacenters.html",
  "/datacenters/": "/datacenters.html",
  "/pay": "/pay.html",
  "/pay/": "/pay.html",
  "/payments": "/pay.html",
  "/payments/": "/pay.html",
  "/PROTOCOL.md": "/CUNI-PROTOCOL.md",
  "/cuni-protocol.md": "/CUNI-PROTOCOL.md",
};

function safeJoin(root, rel) {
  const p = path.normalize(path.join(root, rel));
  if (!p.startsWith(root)) return null;
  return p;
}

function sendFile(res, filePath, req) {
  // M10 defense-in-depth: a denied basename is never served, even if a
  // caller resolved it through a rewrite. (resolveStatic enforces the
  // full allowlist; this is the last gate before bytes leave the box.)
  if (isDeniedStaticBasename(filePath)) {
    res.writeHead(404, { "Content-Type": "application/json", ...trustHeaders() });
    res.end(JSON.stringify({ ok: false, error: "not_found" }));
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  const base = path.basename(filePath);
  let type = MIME[ext] || "application/octet-stream";
  if (base === "mcp-registry-auth") type = "text/plain; charset=utf-8";
  if (base === "SKILL.md" || ext === ".md") type = "text/markdown; charset=utf-8";
  const rested = fromRest(filePath);
  const wantsGz = /\bgzip\b/.test(String(req?.headers?.["accept-encoding"] || ""));
  const gz = wantsGz && !String(req?.headers?.range || "") ? fromRestGzip(filePath) : null;
  const data = gz || rested || readSiteFile(filePath);
  const total = data.length;
  const cache =
    base === "mcp-registry-auth"
      ? "no-store"
      : base === "index.html"
        ? "no-cache, max-age=0, must-revalidate"
      : ext === ".html" || ext === ".txt" || ext === ".md" || ext === ".json"
        ? "public, max-age=60"
        : "public, max-age=3600";
  const via = gz ? "open-gzip" : rested ? "open" : "disk";
  const range = String(req?.headers?.range || "");
  const m = /^bytes=(\d*)-(\d*)$/.exec(range);
  if (m && (m[1] !== "" || m[2] !== "")) {
    const start = m[1] === "" ? Math.max(0, total - Number(m[2])) : Math.min(Number(m[1]), total);
    const end = m[2] === "" ? total - 1 : Math.min(Number(m[2]), total - 1);
    if (start <= end && start < total) {
      const slice = data.subarray(start, end + 1);
      res.writeHead(206, {
        "Content-Type": type,
        "Content-Length": slice.length,
        "Content-Range": `bytes ${start}-${end}/${total}`,
        "Accept-Ranges": "bytes",
        "Cache-Control": cache,
        "X-Host": "fly-slidphilabs",
        "X-Phi-Rest": via,
        ...trustHeaders(),
      });
      res.end(slice);
      return;
    }
  }
  const headers = {
    "Content-Type": type,
    "Content-Length": total,
    "Accept-Ranges": "bytes",
    "Cache-Control": cache,
    "X-Host": "fly-slidphilabs",
    "X-Phi-Rest": via,
    Vary: "Accept-Encoding",
    Link: '</.well-known/mcp/server-card.json>; rel="mcp", </mcp>; rel="mcp-endpoint", </api/agent>; rel="alternate"; type="application/json", </llms.txt>; rel="alternate"; type="text/plain", </SKILL.md>; rel="alternate"; type="text/markdown"',
    ...trustHeaders(),
  };
  if (gz) headers["Content-Encoding"] = "gzip";
  res.writeHead(200, headers);
  res.end(data);
}

function notFound(res, msg = "not found") {
  res.writeHead(404, { "Content-Type": "application/json", ...trustHeaders() });
  res.end(JSON.stringify({ error: msg }));
}

// Security fix 2026-11-22: bodies were read with no limit on a 512 MB
// machine, so one large upload could take down the site, API and webhooks.
// Handlers cap their own inputs at 1-4 MB; this is the outer guard.
const MAX_BODY_BYTES = (() => {
  const n = Math.floor(Number(process.env.MAX_BODY_BYTES));
  return Number.isSafeInteger(n) && n > 0 ? n : 32 * 1024 * 1024;
})();

class BodyTooLarge extends Error {
  constructor(limit) {
    super("body_too_large");
    this.limit = limit;
  }
}

function readBody(req, limit = MAX_BODY_BYTES) {
  const declared = Number(req.headers["content-length"]);
  if (Number.isFinite(declared) && declared > limit) {
    req.resume(); // discard; the 413 is sent with Connection: close
    return Promise.reject(new BodyTooLarge(limit));
  }
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let over = false;
    req.on("data", (c) => {
      if (over) return; // keep draining so the 413 can be delivered
      size += c.length;
      if (size > limit) {
        over = true;
        chunks.length = 0;
        reject(new BodyTooLarge(limit));
        return;
      }
      chunks.push(c);
    });
    req.on("end", () => { if (!over) resolve(Buffer.concat(chunks)); });
    req.on("error", (e) => { if (!over) reject(e); });
  });
}

function makeRes(nodeRes) {
  const r = {
    statusCode: 200,
    headers: {},
    setHeader(k, v) {
      this.headers[k] = v;
      try { nodeRes.setHeader(k, v); } catch { /* */ }
    },
    getHeader(k) {
      return this.headers[k] || nodeRes.getHeader(k);
    },
    end(body) {
      if (!nodeRes.headersSent) {
        nodeRes.statusCode = this.statusCode || 200;
        for (const [k, v] of Object.entries(this.headers)) {
          try { nodeRes.setHeader(k, v); } catch { /* */ }
        }
        // H8: every API response carries the security headers, even
        // when the handler set none. Handler-set values win.
        try { applySecurityHeaders(nodeRes); } catch { /* */ }
      }
      if (body === undefined || body === null) nodeRes.end();
      else if (Buffer.isBuffer(body)) nodeRes.end(body);
      else if (typeof body === "object") {
        if (!nodeRes.getHeader("Content-Type")) {
          nodeRes.setHeader("Content-Type", "application/json; charset=utf-8");
        }
        nodeRes.end(JSON.stringify(body));
      } else nodeRes.end(String(body));
    },
    status(code) {
      this.statusCode = code;
      nodeRes.statusCode = code;
      return this;
    },
    json(obj) {
      this.setHeader("Content-Type", "application/json; charset=utf-8");
      this.end(JSON.stringify(obj));
    },
  };
  return r;
}

const handlerCache = new Map();

async function loadApiHandler(apiPath) {
  let rel = apiPath.replace(/^\/api\/?/, "");
  if (!rel) return null;
  // H9: explicit route allowlist, checked BEFORE any import. Test files,
  // lib helpers, dotfiles, and traversal segments are never loaded —
  // importing a test file executed its tests inside the live server.
  if (!isAllowedApiRoute(rel)) return null;
  const apiRoot = path.join(ROOT, "api");
  const candidates = [
    path.join(ROOT, "api", rel + ".js"),
    path.join(ROOT, "api", rel, "index.js"),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c) && c.startsWith(apiRoot + path.sep)) {
      const key = c;
      if (!handlerCache.has(key)) {
        const mod = await import(pathToFileURL(c).href + `?t=${Date.now()}`);
        const h = mod.default || mod.handler;
        // Only a function export is a route. Anything else (a pure
        // module that happens to sit under api/) is not loadable as
        // a handler and is never cached as one.
        handlerCache.set(key, typeof h === "function" ? h : null);
      }
      return handlerCache.get(key);
    }
  }
  return null;
}

async function handleApi(req, res, url) {
  try {
    res.setHeader(
      "Link",
      '</.well-known/mcp/server-card.json>; rel="mcp", </mcp>; rel="mcp-endpoint", </api/agent>; rel="alternate"; type="application/json"'
    );
  } catch { /* */ }
  const handler = await loadApiHandler(url.pathname);
  if (!handler) {
    notFound(res, "api_not_found");
    return;
  }
  let raw;
  try {
    raw = await readBody(req);
  } catch (e) {
    if (e instanceof BodyTooLarge) {
      if (!res.headersSent) {
        res.writeHead(413, { "Content-Type": "application/json", Connection: "close", ...trustHeaders() });
        res.end(JSON.stringify({ ok: false, error: "body_too_large", max_bytes: e.limit }));
      }
      return;
    }
    throw e;
  }
  let body = undefined;
  const ct = String(req.headers["content-type"] || "");
  if (raw.length && ct.includes("application/json")) {
    try { body = JSON.parse(raw.toString("utf8") || "{}"); } catch { body = {}; }
  } else if (raw.length) {
    body = raw;
  }
  const query = Object.fromEntries(url.searchParams.entries());
  // H5: strip incoming seat headers at the boundary. Seats are set only
  // from a verified claim or HMAC check inside the handlers; a caller
  // header must never reach them. (Owner-token and box headers are not
  // seat headers and are left alone.)
  stripSeatHeaders(req.headers);
  // rawBody: exact request bytes (Stripe webhooks must verify HMAC over these).
  const vercelReq = Object.assign(req, { query, body, rawBody: raw, url: url.pathname + url.search });
  const vercelRes = makeRes(res);
  try {
    await handler(vercelReq, vercelRes);
    if (!res.writableEnded && !res.headersSent) vercelRes.end();
  } catch (e) {
    // L3: generic client error; the exception (which may carry absolute
    // paths) goes to the server log only, keyed by request_id.
    const request_id = logInternal(req, url.pathname, e);
    if (!res.headersSent) {
      res.writeHead(500, { "Content-Type": "application/json", ...trustHeaders() });
      res.end(JSON.stringify({ ok: false, error: "internal", request_id }));
    }
  }
}

function resolveStatic(pathname) {
  let p = pathname.split("?")[0];
  if (p.length > 1 && p.endsWith("/")) p = p.slice(0, -1);
  // M10: REWRITES targets are intentional publications (e.g. /codex.json
  // -> /lab/DIVINE_CODEX.json); only the `lab` segment may be bypassed
  // by a rewrite, and never the basename deny. Every resolved file is
  // gated by the static allowlist before it is served.
  const viaRewrite = Boolean(REWRITES[p] || REWRITES[p + "/"]);
  if (viaRewrite) p = REWRITES[p] || REWRITES[p + "/"];
  // The allowlist expects URL separators even when the filesystem uses Windows paths.
  const allowed = (file) => file && isPublicStaticPath(path.relative(ROOT, file).split(path.sep).join("/"), { viaRewrite });
  let file = safeJoin(ROOT, p === "/" ? "index.html" : p.replace(/^\//, ""));
  if (file && fs.existsSync(file) && fs.statSync(file).isFile()) return allowed(file) ? file : null;
  if (file && fs.existsSync(file) && fs.statSync(file).isDirectory()) {
    const idx = path.join(file, "index.html");
    if (fs.existsSync(idx)) return allowed(idx) ? idx : null;
  }
  if (!p.endsWith(".html") && !p.includes(".")) {
    const html = safeJoin(ROOT, p.replace(/^\//, "") + ".html");
    if (html && fs.existsSync(html)) return allowed(html) ? html : null;
  }
  return null;
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    const host = String(req.headers.host || "").split(":")[0].toLowerCase();
    if (host === "slidphilabs.com" && url.pathname !== "/.well-known/mcp-registry-auth") {
      res.writeHead(301, {
        Location: "https://www.slidphilabs.com" + url.pathname + url.search,
        "Cache-Control": "no-store",
        ...trustHeaders(),
      });
      return res.end();
    }
    const external = {
      "/cuni-studio": "https://spl-cuni-studio.fly.dev/",
      "/cuni-studio/": "https://spl-cuni-studio.fly.dev/",
    };
    if (external[url.pathname]) {
      res.writeHead(302, { Location: external[url.pathname], "Cache-Control": "no-store", ...trustHeaders() });
      return res.end();
    }
    // Product subdomains: <product>.slidphilabs.com/ serves that product's
    // homepage (subs/<product>/index.html). API, MCP, healthz, and every
    // other path behave exactly as on www.
    const SUBS = { acp: 1, agentrider: 1, cuni: 1, gitdepot: 1, pcc: 1, psi: 1, persist: 1 };
    const SUB_HOME = { persist: "/persist.html", pcc: "/pcc/mosaic/index.html", cuni: "/cuni.html" };
    const sub = host.endsWith(".slidphilabs.com")
      ? host.slice(0, -".slidphilabs.com".length)
      : "";
    if (SUBS[sub] && (url.pathname === "/" || url.pathname === "/index.html")) {
      url.pathname = SUB_HOME[sub] || `/subs/${sub}/index.html`;
    }
    const p0 = url.pathname.replace(/\/$/, "") || "/";
    const gone = {
      "/mosaic": "/pcc/mosaic", // short link for the PCC: Mosaic page
      "/gc": "/pcc",
      "/aware": "/pcc",
      "/tru8": "/specialist",
      "/codec": "/pcc",
      "/ledger": "/pcc",
      "/gate": "/pcc",
      "/codex": "/about",
      "/divine-codex": "/about",
      "/receipts/gc-diner-dialA-mozilla.json": "/receipts/pcc-diner-dial-a-mozilla.json",
      "/receipts/pcc-diner-dialA-mozilla.json": "/receipts/pcc-diner-dial-a-mozilla.json",
    };
    // Pages retired by the truth rebuild (content/truth.json -> lib/site-redirects.json)
    // move permanently to the closest new page. They win over the older table.
    const moved = SITE_REDIRECTS[p0] || gone[p0];
    if (moved) {
      const [movedPath, movedHash] = moved.split("#");
      res.writeHead(301, {
        Location: "https://www.slidphilabs.com" + movedPath + url.search + (movedHash ? "#" + movedHash : ""),
        "Cache-Control": "public, max-age=3600",
        ...trustHeaders(),
      });
      return res.end();
    }
    // SEO coverage fix 2026-12-20: collapse duplicate URL variants with
    // permanent redirects instead of serving 200s that Google files as
    // "Alternate page with proper canonical tag" (823 pages in Search
    // Console). /x.html -> /x, /index.html -> /, /dir/index.html -> /dir/,
    // and trailing slash -> clean URL except /explore/*/ whose canonicals
    // keep the slash. Retired-page redirects win and resolve in one hop.
    if ((req.method === "GET" || req.method === "HEAD") && !url.pathname.startsWith("/api/")) {
      let canon = null;
      if (url.pathname === "/index.html") canon = "/";
      else if (url.pathname.endsWith("/index.html")) canon = url.pathname.slice(0, -"index.html".length);
      else if (url.pathname.endsWith(".html")) canon = url.pathname.slice(0, -".html".length) || "/";
      else if (url.pathname.length > 1 && url.pathname.endsWith("/") && !url.pathname.startsWith("/explore/")) canon = url.pathname.replace(/\/+$/, "") || "/";
      if (canon && canon !== url.pathname) {
        const final = SITE_REDIRECTS[canon.replace(/\/$/, "") || "/"] || gone[canon.replace(/\/$/, "") || "/"] || canon;
        const [finalPath, finalHash] = final.split("#");
        res.writeHead(301, {
          Location: "https://www.slidphilabs.com" + finalPath + url.search + (finalHash ? "#" + finalHash : ""),
          "Cache-Control": "public, max-age=3600",
          ...trustHeaders(),
        });
        return res.end();
      }
    }
    // H4: protected paths require a VERIFIED credential (owner token,
    // valid x402 claim, or verified Rider JWT) — a non-empty header
    // alone no longer opens them.
    const pq = await sitePqDecisionAsync({
      path: url.pathname,
      headers: req.headers,
      verifyCredential: (headers) => verifyProtectedCredential(headers),
    });
    if (pq && pq.ok === false) {
      res.writeHead(403, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        ...trustHeaders(),
      });
      res.end(JSON.stringify({
        ok: false,
        error: pq.reason,
        fail_closed: true,
        module_certificate: null,
      }));
      return;
    }
    const rewritten = siteRewrite(url.pathname);
    if (rewritten) {
      url.pathname = rewritten;
      await handleApi(req, res, url);
      return;
    }
    const tollName = url.pathname.startsWith("/v1/") ? url.pathname.slice(4) : "";
    if (TOLL_TOOLS.includes(tollName)) {
      // M8: capped request read (the outer 32 MB guard) — the old
      // code buffered the whole stream with no limit.
      let raw;
      try {
        raw = await readCappedBuffer(req);
      } catch (e) {
        if (e && e.code === "body_too_large") {
          res.writeHead(413, { "Content-Type": "application/json", ...trustHeaders() });
          res.end(JSON.stringify({ ok: false, error: "body_too_large", limit: e.limit }));
          return;
        }
        throw e;
      }
      const hopIn = {};
      for (const name of [
        "content-type",
        "authorization",
        "x-merchant-key",
        "payment-signature",
        "x-payment",
        "x-agent-rider",
        "x-agent-warrant",
      ]) {
        if (req.headers[name]) hopIn[name] = req.headers[name];
      }
      if (!hopIn["content-type"]) hopIn["content-type"] = "application/json";
      const tollDest = tollUrl(tollName);
      if (sitePqEnabled()) {
        const edge = assessDestination(tollDest);
        if (!edge.ok) {
          res.writeHead(403, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...trustHeaders() });
          res.end(JSON.stringify({ ok: false, error: "egress_blocked", fail_closed: true, module_certificate: null }));
          return;
        }
      }
      let up;
      try {
        up = await fetch(tollDest, {
          method: req.method,
          headers: hopIn,
          body: req.method === "POST" ? raw : undefined,
          signal: AbortSignal.timeout(90000),
        });
      } catch (err) {
        res.writeHead(502, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", ...trustHeaders() });
        res.end(JSON.stringify({ ok: false, error: "upstream_unreachable", tool: tollName, detail: String(err.message || err) }));
        return;
      }
      // M8: capped upstream response — abort past the cap instead
      // of buffering an unbounded arrayBuffer().
      const cappedUp = await readCappedResponse(up, MAX_BODY_BYTES);
      const buf = cappedUp.ok
        ? cappedUp.body
        : Buffer.from(JSON.stringify({ ok: false, error: "payload_too_large", limit: cappedUp.limit }));
      const hop = {
        "Content-Type": up.headers.get("content-type") || "application/json",
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "no-store",
        ...trustHeaders(),
      };
      for (const name of ["payment-required", "x-payment-required", "payment-response", "x-payment-response"]) {
        const value = up.headers.get(name);
        if (value) hop[name] = value;
      }
      res.writeHead(cappedUp.ok ? up.status : 413, hop);
      res.end(buf);
      return;
    }
    const classicVerbs = ["/v1/check", "/v1/translate", "/v1/squeeze", "/v1/deposit", "/v1/replicate"];
    const callVerbs = ["/v1/ingest", "/v1/audit", "/v1/money", "/v1/time", "/v1/chain", "/v1/ship", "/v1/parity"];
    const verbCard = {
      "/v1/check": ["0.05", "First 100 a month free."],
      "/v1/translate": ["0.10", "Hosted translate. The Studio paste stays free."],
      "/v1/ingest": ["0.10", ""],
      "/v1/money": ["0.25", ""],
      "/v1/time": ["0.25", ""],
      "/v1/parity": ["0.25", ""],
      "/v1/chain": ["0.50", ""],
      "/v1/ship": ["0.50", ""],
      "/v1/audit": ["1.00", ""],
      "/v1/squeeze": ["0.10", "One call. Separate from the PCC gigabyte meter."],
    };
    if ((classicVerbs.includes(url.pathname) || callVerbs.includes(url.pathname)) && req.method !== "POST") {
      const card = verbCard[url.pathname] || [null, ""];
      res.writeHead(405, {
        Allow: "POST",
        "Content-Type": "application/json; charset=utf-8",
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "no-store",
        ...trustHeaders(),
      });
      res.end(JSON.stringify({
        ok: false,
        refuse: "use POST",
        method: "POST",
        path: url.pathname,
        usd: card[0],
        note: card[1],
      }));
      return;
    }
    if (classicVerbs.includes(url.pathname) || callVerbs.includes(url.pathname) || url.pathname.startsWith("/v1/deposit/")) {
      const classicStore = (process.env.LAB_AGENT_URL || "https://spl-lab-agent.fly.dev").replace(/\/$/, "");
      const callStore = (process.env.LAB_CALLS_URL || "https://spl-lab-agent2.fly.dev").replace(/\/$/, "");
      const store = callVerbs.includes(url.pathname) ? callStore : classicStore;
      if (sitePqEnabled()) {
        const edge = assessDestination(store);
        if (!edge.ok) {
          res.writeHead(403, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...trustHeaders() });
          res.end(JSON.stringify({ ok: false, error: "egress_blocked", fail_closed: true, module_certificate: null }));
          return;
        }
      }
      // M8: capped request read + capped upstream response (see the
      // toll branch above for the same guards).
      let raw;
      try {
        raw = await readCappedBuffer(req);
      } catch (e) {
        if (e && e.code === "body_too_large") {
          res.writeHead(413, { "Content-Type": "application/json", ...trustHeaders() });
          res.end(JSON.stringify({ ok: false, error: "body_too_large", limit: e.limit }));
          return;
        }
        throw e;
      }
      const up = await fetch(store + url.pathname, {
        method: req.method,
        headers: {
          "content-type": req.headers["content-type"] || "application/json",
          "payment-signature": req.headers["payment-signature"] || "",
          "x-payment": req.headers["x-payment"] || "",
        },
        body: req.method === "POST" ? raw : undefined,
        signal: AbortSignal.timeout(90000),
      });
      const cappedUp = await readCappedResponse(up, MAX_BODY_BYTES);
      const buf = cappedUp.ok
        ? cappedUp.body
        : Buffer.from(JSON.stringify({ ok: false, error: "payload_too_large", limit: cappedUp.limit }));
      const hop = {
        "Content-Type": up.headers.get("content-type") || "application/json",
        "Access-Control-Allow-Origin": "*",
        ...ncaHeaders(),
        ...trustHeaders(),
      };
      for (const name of ["payment-required", "x-payment-required", "payment-response", "x-payment-response"]) {
        const value = up.headers.get(name);
        if (value) hop[name] = value;
      }
      res.writeHead(cappedUp.ok ? up.status : 413, hop);
      res.end(buf);
      return;
    }
    if (url.pathname === "/api/version" || url.pathname === "/version") {
      res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store", ...trustHeaders() });
      res.end(JSON.stringify({
        app: process.env.FLY_APP_NAME || "spl-slidphilabs",
        git_sha: process.env.GIT_SHA || null,
        machine_version: process.env.FLY_MACHINE_VERSION || null,
        image: process.env.FLY_IMAGE_REF || null,
      }));
      return;
    }
    // /v1/* is the canonical API prefix; /api/* is a supported alias
    // resolving to the same handlers. The five lab-agent verbs above proxy
    // upstream first; any other /v1/<name> dispatches through the same
    // handleApi() loader as /api/<name> (including subdir handlers such
    // as /v1/warrant/issue -> api/warrant/issue.js).
    if (url.pathname.startsWith("/v1/")) {
      url.pathname = "/api/" + url.pathname.slice(4);
      await handleApi(req, res, url);
      return;
    }
    if (url.pathname === "/healthz" || url.pathname === "/api/healthz") {
      const body = attachNca(
        {
          ok: true,
          host: "fly",
          app: process.env.FLY_APP_NAME || "slidphilabs",
          at: new Date().toISOString(),
          pq_sentinels: sitePqEnabled(),
          pq_enforced: sitePqEnabled() ? ["TRAFFIC", "EDGE"] : [],
          module_certificate: null,
        },
        "health", { ok: true }
      );
      res.writeHead(200, { "Content-Type": "application/json", ...ncaHeaders(), ...trustHeaders() });
      res.end(JSON.stringify(body));
      return;
    }
    if (url.pathname === "/api/nca" || url.pathname === "/nca") {
      res.writeHead(200, { "Content-Type": "application/json", ...ncaHeaders(), ...trustHeaders() });
      res.end(JSON.stringify(ncaReport({ point: "status", app: "slidphilabs" })));
      return;
    }
    if (url.pathname === "/mcp" || url.pathname === "/mcp/") {
      url.pathname = "/api/mcp";
      await handleApi(req, res, url);
      return;
    }
    if (url.pathname.startsWith("/api/")) {
      await handleApi(req, res, url);
      return;
    }
    const p = url.pathname.toLowerCase();
    if (
      p === "/lab" ||
      p.startsWith("/lab/") ||
      p === "/drverified" ||
      p === "/drverified.html" ||
      p === "/methods.md" ||
      p === "/wix-home-copy.md" ||
      p === "/agentic_marketing.md" ||
      p === "/share.md" ||
      p === "/codex" ||
      p === "/codex.html" ||
      p === "/ideas" ||
      p === "/ideas.html" ||
      p.startsWith("/ideas/") ||
      p === "/truth" ||
      p === "/truth/" ||
      p === "/truth.html" ||
      p.startsWith("/truth/")
    ) {
      notFound(res, "not_found");
      return;
    }
    if (p === "/hq" || p === "/hq/" || p.startsWith("/hq/")) {
      url.pathname = "/hq.html";
    }
    if (
      url.pathname.includes("..") ||
      url.pathname.startsWith("/server.mjs") ||
      url.pathname.startsWith("/Dockerfile") ||
      url.pathname.startsWith("/fly.toml")
    ) {
      notFound(res);
      return;
    }
    const file = resolveStatic(url.pathname);
    if (!file) {
      notFound(res, "not_found");
      return;
    }
    sendFile(res, file, req);
  } catch (e) {
    console.error(e);
    if (!res.headersSent) {
      res.writeHead(500, { "Content-Type": "text/plain", ...trustHeaders() });
      res.end("error");
    }
  }
});

// Daily log rotation sweep (LAB50 step 36): money ledgers snapshotted, never
// truncated; operational logs rotated; archives older than 90d deleted.
const LOG_DIR = process.env.AUTH_DIR || "/data";
function sweepLogs() {
  try {
    for (const r of sweep(LOG_DIR, realFs())) {
      if (r.action !== "keep") console.log(`[slidphilabs] log-rotate ${r.file}: ${r.action} (${r.reason || ""})`);
    }
  } catch (e) {
    console.error(`[slidphilabs] log-rotate failed: ${String((e && e.message) || e)}`);
  }
}
const rest = bootRest(ROOT, undefined, readSiteFile);
server.listen(PORT, HOST, () => {
  console.log(`[slidphilabs] fly host http://${HOST}:${PORT} root=${ROOT} phi-rest=${rest.n}/${rest.bytes}`);
  sweepLogs();
  setInterval(sweepLogs, 24 * 3600 * 1000).unref();
});
