/**
 * Site door for the Quad Sentinels.
 * TRAFFIC and EDGE run here. PASSPORT and SEAL stay in rider-pq-sentinels.
 * This process does not mint or verify ML-DSA or ML-KEM.
 * module_certificate is null. No CAVP or FIPS claim.
 *
 * SITE_PQ_SENTINELS defaults on. The only bypass is 0, false, no, or off.
 */
export const MODULE_CERTIFICATE = null;
export const ENFORCED = ["TRAFFIC", "EDGE"];

// /api/compress and /mcp stay off this list. This host sells them, and a missing payment is a 402.
export const PROTECTED_PREFIXES = [
  "/api/rider",
  "/api/dm",
  "/api/grants",
  "/api/toll",
  "/api/warrant",
  "/api/chamber",
  "/v1/seal",
  "/api/quikgater",
  "/api/exactodds",
  "/api/pcc",
  "/api/pulsar",
  "/api/tnssrc",
  "/api/trustream",
  "/api/hq",
  "/api/gitdepot",
  "/api/awlpay",
];

export const ANONYMOUS_PATHS = new Set([
  "/healthz",
  "/api/health",
  "/health",
  "/llms.txt",
  "/robots.txt",
  "/.well-known/jwks.json",
]);

const BLOCKED_HOSTS = ["localhost", "metadata.google.internal", "metadata.goog"];
const BLOCKED_SUFFIXES = [".internal", ".local", ".localhost"];

export function sitePqEnabled() {
  const raw = process.env.SITE_PQ_SENTINELS;
  if (raw == null || raw === "") return true;
  return !["0", "false", "no", "off"].includes(String(raw).trim().toLowerCase());
}

function ipv4Token(token) {
  const t = String(token).trim().toLowerCase();
  if (!t) return null;
  if (t.startsWith("0x")) {
    if (!/^0x[0-9a-f]+$/.test(t)) return null;
    const n = Number.parseInt(t, 16);
    return Number.isSafeInteger(n) ? n : null;
  }
  if (t.length > 1 && t.startsWith("0") && /^[0-7]+$/.test(t)) {
    return Number.parseInt(t, 8);
  }
  if (/^\d+$/.test(t)) {
    const n = Number.parseInt(t, 10);
    return Number.isSafeInteger(n) ? n : null;
  }
  return null;
}

function ipv4FromParts(parts) {
  const nums = [];
  for (const part of parts) {
    const n = ipv4Token(part);
    if (n == null || n > 255) return null;
    nums.push(n);
  }
  return (((nums[0] << 24) | (nums[1] << 16) | (nums[2] << 8) | nums[3]) >>> 0);
}

export function parseIp(host) {
  const text = String(host).trim().replace(/^\[|\]$/g, "");
  if (!text) return null;
  if (text.includes(":")) return { v: 6, text: text.toLowerCase() };
  if (text.toLowerCase().startsWith("0x") || /^\d+$/.test(text)) {
    const n = ipv4Token(text);
    if (n != null && n >= 0 && n <= 0xffffffff) return { v: 4, n: n >>> 0 };
    return null;
  }
  const parts = text.split(".");
  if (parts.length === 4) {
    const n = ipv4FromParts(parts);
    return n == null ? null : { v: 4, n };
  }
  return null;
}

function dangerousIp(ip) {
  if (!ip) return false;
  if (ip.v === 6) {
    const text = ip.text;
    if (text === "::1" || text === "::") return true;
    if (text.startsWith("fe80:") || text.startsWith("ff")) return true;
    const mapped = text.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return dangerousIp({ v: 4, n: ipv4FromParts(mapped[1].split(".")) });
    return false;
  }
  const n = ip.n >>> 0;
  if (n === 0) return true;
  if ((n >>> 24) === 127) return true;
  if ((n >>> 16) === 0xa9fe) return true;
  if ((n >>> 28) === 0xe) return true;
  return false;
}

export function normalizeRequestPath(path) {
  if (typeof path !== "string" || path === "") return null;
  if (path.includes("\u0000") || path.includes("\\")) return null;
  let raw;
  try {
    raw = decodeURIComponent(path);
  } catch {
    return null;
  }
  if (raw.includes("\u0000") || raw.includes("\\") || raw === "") return null;
  if (!raw.startsWith("/")) raw = `/${raw}`;
  const parts = [];
  for (const part of raw.split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") {
      if (parts.length === 0) return null;
      parts.pop();
      continue;
    }
    parts.push(part);
  }
  return `/${parts.join("/")}`;
}

export function isProtected(path) {
  const folded = String(path).toLowerCase();
  return PROTECTED_PREFIXES.some((prefix) => folded === prefix || folded.startsWith(`${prefix}/`));
}

export function isAnonymous(path) {
  const folded = String(path).toLowerCase();
  return ANONYMOUS_PATHS.has(folded) || ANONYMOUS_PATHS.has(folded.replace(/\/$/, ""));
}

function hasRider(headers) {
  const bag = headers || {};
  const read = (name) => {
    const direct = bag[name];
    if (direct) return direct;
    const found = Object.keys(bag).find((key) => key.toLowerCase() === name);
    return found ? bag[found] : "";
  };
  return Boolean(read("x-agent-rider") || read("authorization"));
}

/**
 * Presence only — a non-empty header. Presence is NOT verification: it
 * does not prove a signature (see llms.txt). Enforcement must use
 * sitePqDecisionAsync with a verifier, or pass credentialVerified: true
 * only after a verified check (claim / owner token / Rider JWT). The sync
 * decision keeps its legacy presence semantics for callers that only
 * need path/egress classification; when credentialVerified is explicitly
 * false, a protected path is denied as unverified.
 */
export function credentialPresent(headers) {
  return hasRider(headers);
}

export function assessDestination(destination) {
  if (destination == null || destination === "") {
    return { ok: true, reason: "no_destination", host: null };
  }
  if (typeof destination !== "string" || destination.includes("\u0000")) {
    return { ok: false, reason: "egress_blocked", host: null, rule: "type" };
  }
  let raw = destination.trim();
  if (!raw) return { ok: false, reason: "egress_blocked", host: null, rule: "empty_host" };
  if (!raw.includes("://")) raw = `http://${raw}`;
  let host;
  try {
    host = new URL(raw).hostname;
  } catch {
    return { ok: false, reason: "egress_blocked", host: null, rule: "empty_host" };
  }
  if (!host) return { ok: false, reason: "egress_blocked", host: null, rule: "empty_host" };
  const folded = host.toLowerCase();
  for (const name of BLOCKED_HOSTS) {
    if (folded === name || folded.endsWith(`.${name}`)) {
      return { ok: false, reason: "egress_blocked", host, rule: name };
    }
  }
  for (const suffix of BLOCKED_SUFFIXES) {
    if (folded.endsWith(suffix)) {
      return { ok: false, reason: "egress_blocked", host, rule: suffix };
    }
  }
  const ip = parseIp(host);
  if (ip && dangerousIp(ip)) {
    return { ok: false, reason: "egress_blocked", host, rule: "dangerous_ip" };
  }
  return { ok: true, reason: "host_ok", host };
}

function deny(reason, extra) {
  return { ok: false, reason, fail_closed: true, enforced: ENFORCED, module_certificate: MODULE_CERTIFICATE, ...extra };
}

function allow(reason) {
  return { ok: true, reason, fail_closed: true, enforced: ENFORCED, module_certificate: MODULE_CERTIFICATE };
}

export function sitePqDecision({ path, headers, destination, credentialVerified } = {}) {
  if (!sitePqEnabled()) return null;
  const norm = normalizeRequestPath(path);
  if (!norm) return deny("path_rejected");
  if (isAnonymous(norm)) {
    const edge = assessDestination(destination);
    if (!edge.ok) return deny("egress_blocked", { host: edge.host });
    return allow("anonymous");
  }
  const alias = norm.startsWith("/v1/") ? `/api/${norm.slice(4)}` : null;
  const protectedPath = isProtected(norm) || Boolean(alias && isProtected(alias));
  if (protectedPath && !hasRider(headers)) return deny("rider_credential_required");
  // H4: when the caller has already run a verified check, an explicit
  // false means "present but unverified" — deny. Undefined keeps the
  // legacy presence-only classification (NOT enforcement).
  if (protectedPath && credentialVerified === false) return deny("rider_credential_unverified");
  const edge = assessDestination(destination);
  if (!edge.ok) return deny("egress_blocked", { host: edge.host });
  return allow(protectedPath ? "traffic_credential_present" : "public");
}

/**
 * Enforcing decision (H4). Runs the sync path/egress checks, then, for a
 * protected path, awaits verifyCredential(headers) — a function returning
 * { ok:true } only for a cryptographically verified credential (owner
 * token, valid x402 claim, or verified Rider JWT). Without a verifier the
 * decision fails closed on any protected path that presents a header.
 */
export async function sitePqDecisionAsync({ path, headers, destination, verifyCredential, credentialVerified } = {}) {
  if (!sitePqEnabled()) return null;
  const norm = normalizeRequestPath(path);
  if (!norm) return deny("path_rejected");
  if (isAnonymous(norm)) {
    const edge = assessDestination(destination);
    if (!edge.ok) return deny("egress_blocked", { host: edge.host });
    return allow("anonymous");
  }
  const alias = norm.startsWith("/v1/") ? `/api/${norm.slice(4)}` : null;
  const protectedPath = isProtected(norm) || Boolean(alias && isProtected(alias));
  if (protectedPath && !hasRider(headers)) return deny("rider_credential_required");
  if (protectedPath) {
    let verified = credentialVerified;
    if (verified === undefined) {
      if (typeof verifyCredential !== "function") return deny("rider_credential_unverified");
      const v = await verifyCredential(headers);
      verified = !!(v && v.ok);
    }
    if (!verified) return deny("rider_credential_unverified");
  }
  const edge = assessDestination(destination);
  if (!edge.ok) return deny("egress_blocked", { host: edge.host });
  return allow(protectedPath ? "traffic_credential_verified" : "public");
}
