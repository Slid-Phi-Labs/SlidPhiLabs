/**
 * Per-challenge payment references for x402 (security review Dec 12,
 * 2026, finding M3). A bare on-chain transfer to payTo is public: anyone
 * watching the chain could submit another buyer's transfer first and
 * take the claim/job. A reference binds one payment attempt to one
 * server-issued challenge:
 *
 *   1. The 402 accepts[] carry `extra.reference`, a server-signed token
 *      (HMAC under X402_CLAIM_SECRET — the same required secret as
 *      claims; see M5) bound to resource + exact amount + network +
 *      buyer email, expiring in 10 minutes, single-use.
 *   2. The payer must carry the reference id on chain: a memo
 *      instruction containing it (Solana), or the EIP-3009 nonce /
 *      transaction input data (Base).
 *   3. The server verifies the signed token, the on-chain carrying,
 *      and consumes the reference exactly once before granting.
 *
 * An observer who copies a broadcast transfer sees the reference id
 * on chain but not the signed token, and cannot present a different
 * signed reference for the same transfer (the on-chain carrying
 * would not match). Solana submissions where THIS server broadcasts
 * the serialized transaction need no reference: the transfer is not
 * public until the server sends it, so there is nothing to front-run.
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 */
import crypto from "node:crypto";
import { existsSync, mkdirSync, openSync, closeSync, writeSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { claimSecret } from "./x402-claim.mjs";

export const REFERENCE_TTL_SEC = 600;
export const REFERENCE_PREFIX = "splref";

function b64url(buf) {
  return Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function b64urlJson(obj) {
  return b64url(JSON.stringify(obj));
}
function hmac(secret, body) {
  return b64url(crypto.createHmac("sha256", secret).update(body).digest());
}

function normEmail(email) {
  return String(email || "").trim().toLowerCase();
}

/** Issue a signed reference for one 402 challenge. Fails closed when
 * the claim secret is unset (M5) — no reference, no bound payment. */
export function issuePaymentReference({ resource, amount_cents, network, email, env = process.env } = {}) {
  const secret = claimSecret();
  if (!secret) return { ok: false, error: "claim_secret_missing" };
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    v: 1,
    ref: crypto.randomBytes(16).toString("hex"),
    resource: String(resource || ""),
    amount_cents: Number(amount_cents) || 0,
    network: String(network || ""),
    email: normEmail(email),
    iat: now,
    exp: now + REFERENCE_TTL_SEC,
  };
  if (!payload.resource || !payload.amount_cents || !payload.network) {
    return { ok: false, error: "reference_fields_incomplete" };
  }
  const body = b64urlJson(payload);
  return { ok: true, token: `${REFERENCE_PREFIX}.${body}.${hmac(secret, body)}`, ref: payload.ref, payload, expires_at: new Date(payload.exp * 1000).toISOString() };
}

/** Verify a presented reference token against the expected challenge
 * binding. Returns { ok, payload } or { ok:false, reason }. Does NOT
 * consume the reference — the handler consumes it before granting. */
export function verifyPaymentReference(token, { resource, amount_cents, network, email, nowSec } = {}) {
  const secret = claimSecret();
  if (!secret) return { ok: false, reason: "claim_secret_missing" };
  const parts = String(token || "").trim().split(".");
  if (parts.length !== 3 || parts[0] !== REFERENCE_PREFIX) return { ok: false, reason: "reference_malformed" };
  const [, body, sig] = parts;
  const expect = hmac(secret, body);
  const a = Buffer.from(sig);
  const b = Buffer.from(expect);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return { ok: false, reason: "reference_bad_sig" };
  let payload;
  try {
    payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return { ok: false, reason: "reference_bad_payload" };
  }
  if (!payload || payload.v !== 1 || !payload.ref) return { ok: false, reason: "reference_bad_payload" };
  const now = Number.isSafeInteger(nowSec) ? nowSec : Math.floor(Date.now() / 1000);
  if (payload.exp && now > payload.exp) return { ok: false, reason: "reference_expired", payload };
  if (resource !== undefined && String(payload.resource || "") !== String(resource || "")) {
    return { ok: false, reason: "reference_resource_mismatch", payload };
  }
  if (amount_cents !== undefined && Number(payload.amount_cents) !== Number(amount_cents)) {
    return { ok: false, reason: "reference_amount_mismatch", payload };
  }
  if (network !== undefined && String(payload.network || "").toLowerCase() !== String(network || "").toLowerCase()) {
    return { ok: false, reason: "reference_network_mismatch", payload };
  }
  if (payload.email && normEmail(email) !== payload.email) {
    return { ok: false, reason: "reference_email_mismatch", payload };
  }
  return { ok: true, payload };
}

/** Extract the reference token from an X-PAYMENT proof, wherever the
 * client put it: proof.reference or proof.payload.reference. */
export function referenceFromProof(proof) {
  if (!proof || typeof proof !== "object") return "";
  const v = proof.reference || proof.payload?.reference || proof.payload?.extra?.reference || "";
  return typeof v === "string" ? v.trim() : "";
}

// ---- on-chain carrying ----

const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
export function base58Decode(s) {
  const str = String(s || "").trim();
  let n = 0n;
  for (const ch of str) {
    const i = B58.indexOf(ch);
    if (i < 0) throw new Error("bad_base58");
    n = n * 58n + BigInt(i);
  }
  let hex = n.toString(16);
  if (hex.length % 2) hex = "0" + hex;
  let leading = 0;
  for (const ch of str) {
    if (ch === "1") leading++;
    else break;
  }
  return Buffer.concat([Buffer.alloc(leading), Buffer.from(hex, "hex")]);
}

/** Does a Solana getTransaction (jsonParsed) carry `ref` in a memo
 * instruction? Handles parsed memo info, base58 instruction data, and
 * plain-string data. Pure; exported for tests. */
export function txContainsMemo(tx, ref) {
  if (!ref || !tx) return false;
  const instructions = tx?.transaction?.message?.instructions || [];
  for (const ix of instructions) {
    const memo = ix?.parsed?.info?.memo;
    if (typeof memo === "string" && memo.includes(ref)) return true;
    const data = ix?.data;
    if (typeof data === "string") {
      if (data.includes(ref)) return true;
      try {
        if (base58Decode(data).toString("utf8").includes(ref)) return true;
      } catch { /* not base58 memo data */ }
    }
    const programId = typeof ix?.programId === "string" ? ix.programId : ix?.programId?.pubkey;
    if (programId && /memo/i.test(programId) && typeof ix?.parsed === "string" && ix.parsed.includes(ref)) return true;
  }
  return false;
}

/** Does an EVM transaction's input data carry `ref`? The reference id
 * is 32 hex chars; payers set the EIP-3009 nonce (or equivalent input
 * field) to it. Checks both the raw hex and the UTF-8 hex encoding. */
export function txInputContainsReference(tx, ref) {
  if (!ref || !tx) return false;
  const input = String(tx.input || tx.data || "").toLowerCase();
  if (!input) return false;
  const refLower = String(ref).toLowerCase();
  if (input.includes(refLower)) return true;
  const utf8Hex = Buffer.from(refLower, "utf8").toString("hex");
  return input.includes(utf8Hex);
}

// ---- single-use consumption (file store, like the spent ledger) ----

function refsDir(env = process.env) {
  const d = env.AUTH_DIR || (existsSync("/data") ? "/data" : null);
  const base = d || join(tmpdir(), "spl-x402-refs");
  const out = join(base, "x402-refs");
  if (!existsSync(out)) mkdirSync(out, { recursive: true, mode: 0o700 });
  return out;
}

/** Atomically consume a reference id once. */
export function consumePaymentReference(ref, meta = {}, env = process.env) {
  const id = String(ref || "").trim();
  if (!/^[0-9a-f]{32}$/.test(id)) return { ok: false, reason: "reference_malformed" };
  const file = join(refsDir(env), `${id}.json`);
  const record = { schema: "spl.x402.ref.v1", ref: id, at: new Date().toISOString(), ...meta };
  try {
    const fd = openSync(file, "wx", 0o600);
    try { writeSync(fd, JSON.stringify(record) + "\n"); } finally { closeSync(fd); }
    return { ok: true, first: true, record };
  } catch (e) {
    if (e && e.code === "EEXIST") return { ok: false, reason: "reference_already_used" };
    throw e;
  }
}
