/**
 * One lab account for every public product.
 * Email + password. scrypt hash. HMAC JWT. File store ( /data if mounted ).
 */
import { createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import fs from "node:fs";
import path from "node:path";

const scryptAsync = promisify(scryptCb);

const ORIGINS = [
  "https://www.slidphilabs.com",
  "https://www.slidphilabs.com",
  "https://rider.slidphilabs.com",
  "https://rider.slidphilabs.com",
  "https://cuni.slidphilabs.com",
  "https://l33t.slidphilabs.com",
  "https://www.slidphilabs.com",
  "https://teachaid.slidphilabs.com",
];

function dir() {
  const d = process.env.AUTH_DIR || (fs.existsSync("/data") ? "/data" : path.join(process.cwd(), "data"));
  fs.mkdirSync(d, { recursive: true });
  return d;
}

/** M5: one required secret per purpose. AUTH_SECRET only (>=16
 * chars); no fallback to LICENSE_HMAC_SECRET and no on-disk
 * generation. Throws when unset/short, so every auth operation
 * fails closed instead of minting tokens under a generated or
 * shared secret. Deployments that relied on auth-secret.txt must
 * set AUTH_SECRET to the existing disk value (or accept re-login). */
function secret() {
  const env = (process.env.AUTH_SECRET || "").trim();
  if (env.length >= 16) return env;
  throw new Error("AUTH_SECRET is not set (16+ characters required); lab auth is disabled until it is set");
}

function storePath() {
  return path.join(dir(), "lab-users.json");
}

function load() {
  try {
    return JSON.parse(fs.readFileSync(storePath(), "utf8"));
  } catch {
    return { users: [] };
  }
}

function save(db) {
  fs.writeFileSync(storePath(), JSON.stringify(db, null, 2) + "\n");
}

function b64url(buf) {
  return Buffer.from(buf)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

/** M7: async scrypt — the blocking scryptSync ran on every login/
 * signup attempt on the event loop. Same parameters (32-byte key),
 * off the hot path via the thread pool. */
async function hashPass(password, salt) {
  const s = salt || randomBytes(16).toString("hex");
  const h = (await scryptAsync(password, s, 32)).toString("hex");
  return { salt: s, hash: h };
}

async function checkPass(password, salt, hash) {
  const got = await scryptAsync(password, salt, 32);
  const want = Buffer.from(hash, "hex");
  return got.length === want.length && timingSafeEqual(got, want);
}

export function cors(req, res) {
  const o = req.headers.origin || "";
  if (ORIGINS.includes(o)) res.setHeader("Access-Control-Allow-Origin", o);
  else res.setHeader("Access-Control-Allow-Origin", ORIGINS[0]);
  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Allow-Credentials", "true");
}

export function publicUser(u) {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    created: u.created,
    has_passkey: Array.isArray(u.passkeys) && u.passkeys.length > 0,
    doors: {
      studio: "https://cuni.slidphilabs.com/",
      rider: "https://rider.slidphilabs.com/",
      chamber: "https://www.slidphilabs.com/chamber",
      box: "https://www.slidphilabs.com/box",
      l33tsaas: "https://l33t.slidphilabs.com/",
      overlord: "https://www.slidphilabs.com/",
      teachaid: "https://teachaid.slidphilabs.com/",
    },
  };
}

export function signToken(user) {
  const header = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = b64url(
    JSON.stringify({
      sub: user.id,
      email: user.email,
      name: user.name,
      // M7: token version — bumped on password change and revocation,
      // so outstanding tokens can be killed. Tokens minted before M7
      // carry no tv and read as version 0.
      tv: user.token_version || 0,
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30,
    })
  );
  const sig = b64url(createHmac("sha256", secret()).update(`${header}.${payload}`).digest());
  return `${header}.${payload}.${sig}`;
}

export function readToken(tok) {
  if (!tok || tok.split(".").length !== 3) return null;
  const [h, p, s] = tok.split(".");
  const want = b64url(createHmac("sha256", secret()).update(`${h}.${p}`).digest());
  if (want.length !== s.length || !timingSafeEqual(Buffer.from(want), Buffer.from(s))) return null;
  try {
    const body = JSON.parse(Buffer.from(p, "base64url").toString("utf8"));
    if (body.exp && body.exp < Math.floor(Date.now() / 1000)) return null;
    // M7: a token whose version no longer matches the account's was
    // revoked by a password change or an explicit revoke.
    const db = load();
    const user = db.users.find((u) => u.id === body.sub || u.email === body.email);
    if (!user) return null;
    if ((body.tv || 0) !== (user.token_version || 0)) return null;
    return body;
  } catch {
    return null;
  }
}

export async function signup({ email, password, name }) {
  const e = String(email || "")
    .trim()
    .toLowerCase();
  const n = String(name || "").trim() || e.split("@")[0];
  const pw = String(password || "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return { error: "bad_email", status: 400 };
  if (pw.length < 8) return { error: "password_min_8", status: 400 };
  const db = load();
  if (db.users.some((u) => u.email === e)) return { error: "email_taken", status: 409 };
  const { salt, hash } = await hashPass(pw);
  const user = {
    id: randomBytes(8).toString("hex"),
    email: e,
    name: n.slice(0, 80),
    salt,
    hash,
    created: new Date().toISOString(),
  };
  db.users.push(user);
  save(db);
  return { user: publicUser(user), token: signToken(user) };
}

export async function login({ email, password }) {
  const e = String(email || "")
    .trim()
    .toLowerCase();
  const pw = String(password || "");
  const db = load();
  const user = db.users.find((u) => u.email === e);
  if (!user || !(await checkPass(pw, user.salt, user.hash))) return { error: "bad_login", status: 401 };
  return { user: publicUser(user), token: signToken(user) };
}

export async function issueAgentKey({ name } = {}) {
  const n = String(name || "agent").trim().slice(0, 80) || "agent";
  const id = randomBytes(8).toString("hex");
  const apiKey = "spl_ag_" + randomBytes(20).toString("hex");
  const { salt, hash } = await hashPass(apiKey);
  const user = {
    id,
    email: `agent-${id}@agents.slidphilabs.com`,
    name: n,
    salt,
    hash,
    kind: "agent",
    api_key_prefix: apiKey.slice(0, 14),
    created: new Date().toISOString(),
  };
  const db = load();
  db.users.push(user);
  save(db);
  return {
    user: publicUser(user),
    token: signToken(user),
    api_key: apiKey,
    note: "Store api_key now. Use Authorization: Bearer <token> or login with the key as password at action=login email=" + user.email,
  };
}

export async function changePassword({ email, old_password, new_password, token }) {
  const pw = String(new_password || "");
  if (pw.length < 8) return { error: "password_min_8", status: 400 };
  const db = load();
  let user = null;
  if (token) {
    const body = readToken(String(token).replace(/^Bearer\s+/i, ""));
    if (body) user = db.users.find((u) => u.id === body.sub || u.email === body.email);
  }
  if (!user) {
    const e = String(email || "").trim().toLowerCase();
    user = db.users.find((u) => u.email === e);
  }
  // M7: the current password is ALWAYS required — a valid token
  // alone no longer changes the password (a stolen token must not
  // lock the owner out of their own account).
  if (!user || !old_password || !(await checkPass(String(old_password), user.salt, user.hash))) {
    return { error: "bad_login", status: 401 };
  }
  const { salt, hash } = await hashPass(pw);
  user.salt = salt;
  user.hash = hash;
  // M7: password change revokes every outstanding token.
  user.token_version = (user.token_version || 0) + 1;
  save(db);
  return { user: publicUser(user), token: signToken(user) };
}

/** M7: revoke every outstanding token for the Bearer-token holder
 * (logout). Bumps the account's token version; pre-existing tokens
 * then fail the version check in readToken. */
export function revokeTokens(header) {
  const t = String(header || "").replace(/^Bearer\s+/i, "").trim();
  const body = readToken(t);
  if (!body) return { ok: false, error: "need_login", status: 401 };
  const db = load();
  const user = db.users.find((u) => u.id === body.sub || u.email === body.email);
  if (!user) return { ok: false, error: "need_login", status: 401 };
  user.token_version = (user.token_version || 0) + 1;
  save(db);
  return { ok: true, user: publicUser(user) };
}

export function meFromAuth(header) {
  const t = String(header || "").replace(/^Bearer\s+/i, "").trim();
  const body = readToken(t);
  if (!body) return null;
  const db = load();
  const user = db.users.find((u) => u.id === body.sub || u.email === body.email);
  return user ? publicUser(user) : null;
}

export { load as loadUsers, save as saveUsers };
