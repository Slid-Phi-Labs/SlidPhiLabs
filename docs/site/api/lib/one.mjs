/**
 * One pass over the lab callables.
 * Identity, standing rider, the compressors, the quote, the warrant,
 * the depot receipt, the PSI fold, the chamber, the warrant receipt.
 * A compressor that does not fit is recorded and left out of the carry.
 * The carry is the smallest buffer that restores the input bytes.
 */
import { createHash, randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import { issueIdentity, verifyIdentity } from "../../../../lab-board/identity/ed25519.mjs";
import { hostAllowed, issueWarrant, verifyWarrant, fileReceipt } from "./warrant.mjs";
import { sealEnvelope, openEnvelope } from "./chamber-seal.mjs";
import { issueStandingRider, verifyStandingRider, STANDING_WAIVER_VERSION } from "./standing-rider.mjs";
import { encode as splEncode, decode as splDecode } from "./spl-codec.mjs";
import { encodeTrustream, decodeTrustream } from "./trustream.mjs";
import { encodeFill, decodeFill } from "./specialist.mjs";
import { packArchive, parseArchive, crc32 } from "./pccz.mjs";
import { fitByteRepeat, packRepeat, decodeLbhxRepeat } from "./repeat-peel.mjs";
import { parseI32le as parseAffineI32, fitAffineExact, packAffineInner, decodeLbhxAffine } from "./affine-peel.mjs";
import {
  wrapLbhxPoly,
  parseI32le as parseWalkI32,
  tryWalkLcgParams,
  fitWalkConstMag,
  packWalkLcg,
  packWalkD1,
  decodeLbhxWalk,
} from "./walk-peel.mjs";
import { compressJsonKeys, decompressJsonKeys } from "../../lab/json_residual/json_keys.mjs";
import { foldContext } from "./fold-api.mjs";
import { createTokenBudget } from "./token-budget.mjs";
import { exactnessGate } from "./exactness-gate.mjs";
import { buildDepotReceipt, verifyDepotReceipt } from "./depot-receipts.mjs";
import { verifyReceipt, receiptToRow } from "./acn-accounting.mjs";
import { computeQuote } from "../suite-pricing.js";
import { lbEncode, lbDecode, lbAware } from "./engines.mjs";
import { pulsarEncode, pulsarDecode } from "./pulsar-host.mjs";

const DEMO_HOST = "www.slidphilabs.com";
const DEMO_ACTION = "invoke";
const DEFAULT_BODY = Buffer.from("hello slid phi lab\n".repeat(48));

function sha256(buf) {
  return createHash("sha256").update(buf).digest("hex");
}

function refuse(where, reason, extra = {}) {
  return { ok: false, where, reason, ...extra };
}

function asBytes(body) {
  if (body == null) return Buffer.from(DEFAULT_BODY);
  if (Buffer.isBuffer(body)) return Buffer.from(body);
  if (body instanceof Uint8Array) return Buffer.from(body);
  if (typeof body === "string") return Buffer.from(body, "utf8");
  return Buffer.from(JSON.stringify(body), "utf8");
}

function keyOrNew(hex) {
  if (hex == null) return randomBytes(32).toString("hex");
  if (typeof hex === "string" && /^[0-9a-fA-F]{64}$/.test(hex)) return hex.toLowerCase();
  return null;
}

function safeguardsOf(input, agentId) {
  const given = input.safeguards && typeof input.safeguards === "object" ? input.safeguards : null;
  if (given) return given;
  return {
    spendCapCents: 100,
    allowedCrossings: ["prove-identity", "carry-memory"],
    velocityPerMin: 10,
    allowedTools: ["invoke", "compress"],
    agent_id: agentId,
  };
}

function waiverOf(input) {
  const given = input.waiver && typeof input.waiver === "object" ? input.waiver : null;
  if (given) return given;
  return { accepted: true, version: STANDING_WAIVER_VERSION, at: new Date().toISOString() };
}

export async function pass(input = {}) {
  const agentId = typeof input.agent_id === "string" && input.agent_id.trim() ? input.agent_id.trim() : "one";
  const raw = asBytes(input.body);
  if (!raw.length) return refuse("body", "empty");
  const keyHex = keyOrNew(input.keyHex);
  const keyHex2 = keyOrNew(input.keyHex2);
  if (!keyHex || !keyHex2) return refuse("chamber", "bad-key");

  let identity;
  try {
    identity = issueIdentity({ agent_id: agentId, ttl_seconds: input.ttl_seconds ?? 900 });
  } catch (e) {
    return refuse("rider", "issue_failed", { detail: String(e && e.message || e).slice(0, 200) });
  }
  const verifiedId = verifyIdentity(identity);
  if (!verifiedId.ok) return refuse("rider", verifiedId.reason || "verify_failed");

  const riderStore = input.riderStore instanceof Map ? input.riderStore : new Map();
  const standing = issueStandingRider(
    { safeguards: safeguardsOf(input, agentId), waiver: waiverOf(input) },
    { store: riderStore },
  );
  if (!standing.ok) return refuse("rider", standing.reason || "standing_failed", { detail: standing.detail || null });
  const standingCheck = verifyStandingRider(standing.receipt.rider_id, { store: riderStore });
  if (!standingCheck.ok) return refuse("rider", standingCheck.reason || "standing_verify_failed");

  const seats = [];
  let best = null;
  function note(name, packed, restored) {
    const packedBuf = Buffer.isBuffer(packed) ? packed : null;
    const back = Buffer.isBuffer(restored) ? restored : null;
    const exact = !!(packedBuf && back && back.equals(raw));
    const bytes = packedBuf ? packedBuf.length : null;
    seats.push({ name, ok: exact, bytes });
    if (exact && bytes < raw.length && (!best || bytes < best.bytes)) {
      best = { name, packed: packedBuf, restored: back, bytes };
    }
  }
  function skip(name, reason) {
    seats.push({ name, ok: false, reason: String(reason || "skip").slice(0, 160) });
  }

  try {
    const blob = encodeTrustream(raw);
    note("trustream", blob, decodeTrustream(blob));
  } catch (e) {
    skip("trustream", e.message);
  }

  try {
    const enc = splEncode(raw);
    for (const t of enc.trials || []) {
      seats.push({ name: `spl:${t.name}`, ok: t.rt === true, bytes: t.bytes, measured: true });
    }
    note("spl-codec", enc.frame, Buffer.from(splDecode(enc.frame)));
  } catch (e) {
    skip("spl-codec", e.message);
  }

  try {
    const filled = encodeFill(raw);
    const frame = Buffer.from(filled.packed_b64, "base64");
    note("fill", frame, decodeFill(frame));
  } catch (e) {
    skip("fill", e.message);
  }

  try {
    const unit = fitByteRepeat(raw);
    if (!unit) skip("repeat", "no-unit");
    else {
      const frame = wrapLbhxPoly(raw.length, packRepeat(unit, raw.length));
      const back = decodeLbhxRepeat(frame);
      note("repeat", frame, back && back.raw);
    }
  } catch (e) {
    skip("repeat", e.message);
  }

  try {
    const vals = parseAffineI32(raw);
    const fit = vals && fitAffineExact(vals);
    if (!fit) skip("affine", "no-fit");
    else {
      const frame = wrapLbhxPoly(raw.length, packAffineInner(fit.start, fit.step, null));
      const back = decodeLbhxAffine(frame);
      note("affine", frame, back && back.raw);
    }
  } catch (e) {
    skip("affine", e.message);
  }

  try {
    const vals = parseWalkI32(raw);
    const lcg = vals && tryWalkLcgParams(vals);
    if (!lcg) skip("walk-lcg", "no-fit");
    else {
      const frame = wrapLbhxPoly(raw.length, packWalkLcg(lcg.step, lcg.seed));
      const back = decodeLbhxWalk(frame);
      note("walk-lcg", frame, back && back.raw);
    }
  } catch (e) {
    skip("walk-lcg", e.message);
  }

  try {
    const vals = parseWalkI32(raw);
    const d1 = vals && fitWalkConstMag(vals);
    if (!d1) skip("walk-d1", "no-fit");
    else {
      let mixed = false;
      for (let i = 1; i < d1.signs.length; i += 1) {
        if (d1.signs[i] !== d1.signs[0]) mixed = true;
      }
      if (!mixed) skip("walk-d1", "affine-territory");
      else {
        const frame = wrapLbhxPoly(raw.length, packWalkD1(d1.start, d1.mag, d1.signs));
        const back = decodeLbhxWalk(frame);
        note("walk-d1", frame, back && back.raw);
      }
    }
  } catch (e) {
    skip("walk-d1", e.message);
  }

  try {
    const text = raw.toString("utf8");
    const packed = compressJsonKeys(text).packed;
    const back = decompressJsonKeys(packed).bytes;
    note("jk01", packed, back);
  } catch (e) {
    skip("jk01", e.message);
  }

  try {
    const arc = packArchive([{
      name: "body",
      stored: true,
      rawLen: raw.length,
      packed: raw,
      crc32: crc32(raw),
    }]);
    const parsed = parseArchive(arc);
    const member = parsed.entries && parsed.entries[0];
    note("pccz", arc, member ? Buffer.from(member.packed) : null);
  } catch (e) {
    skip("pccz", e.message);
  }

  async function tryHost(name, encodeFn, decodeFn) {
    try {
      const blob = await encodeFn(raw);
      if (!blob) {
        skip(name, "absent");
        return;
      }
      note(name, blob, await decodeFn(blob));
    } catch (e) {
      skip(name, e.message);
    }
  }
  await tryHost("lb", lbEncode, lbDecode);
  await tryHost("lb-aware", lbAware, lbDecode);
  await tryHost("pulsar", pulsarEncode, pulsarDecode);

  const carried = best || { name: "raw", packed: raw, restored: raw, bytes: raw.length };
  seats.push({ name: "raw", ok: true, bytes: raw.length });

  const rawSha = sha256(raw);
  const carriedSha = sha256(carried.packed);
  const exactness = exactnessGate([
    { name: "raw", stdout: rawSha },
    { name: carried.name, stdout: sha256(carried.restored) },
  ]);
  if (!exactness.ok) return refuse("exactness", exactness.reason || "mismatch", { seats, exactness });

  const quote = computeQuote({ bytes: raw.length, op: "compress", product: "auto" });
  if (!quote || quote.ok !== true) return refuse("quote", "quote_failed", { seats });

  const issued = issueWarrant({
    demo: true,
    rider: { agent_id: agentId, operator_id: agentId },
    max_usd: Math.max(1, (quote.amount_cents || 0) / 100),
    ttl_seconds: input.ttl_seconds ?? 900,
  });
  if (!issued.ok) return refuse("warrant", issued.reason || "issue_failed", { seats });
  if (!hostAllowed(issued.warrant.allow_hosts, DEMO_HOST)) {
    return refuse("warrant", "host_not_allowed", { seats });
  }
  const warrantCheck = verifyWarrant(issued.token, { host: DEMO_HOST, action: DEMO_ACTION });
  if (!warrantCheck.ok) return refuse("warrant", warrantCheck.reason || "verify_failed", { seats });

  const depot = buildDepotReceipt({
    op: "publish",
    team: agentId,
    sha256: carriedSha,
    bytes: carried.bytes,
  });
  if (!depot) return refuse("depot", "build_failed", { seats });
  const depotCheck = verifyDepotReceipt(depot, { team: agentId });
  if (!depotCheck.ok) return refuse("depot", depotCheck.reason || "verify_failed", { seats });

  const query = typeof input.query === "string" && input.query.trim() ? input.query.trim() : "slid";
  const text = raw.toString("utf8");
  const fold = foldContext({ text, query });
  let budget = null;
  if (fold.ok) {
    const tb = createTokenBudget({ capTokens: input.cap_tokens ?? 100_000 });
    budget = tb.charge(agentId, fold.outTokens || 0);
    if (!budget.ok) return refuse("psi", "budget_exceeded", { seats, budget });
  }
  const psi = {
    d: new Date().toISOString().slice(0, 10),
    c: "one",
    o: `${carried.name} ${raw.length}->${carried.bytes}`,
    agent_id: agentId,
    rider_id: standing.receipt.rider_id,
    fold: fold.ok ? {
      inTokens: fold.inTokens,
      outTokens: fold.outTokens,
      ratio: fold.ratio,
      output_digest: fold.output_digest,
    } : null,
    budget: budget ? { used_tokens: budget.used_tokens, cap_tokens: budget.cap_tokens } : null,
  };

  const record = {
    agent_id: agentId,
    rider_id: standing.receipt.rider_id,
    warrant_id: issued.warrant.id,
    action: DEMO_ACTION,
    host: DEMO_HOST,
    method: carried.name,
    raw_bytes: raw.length,
    carried_bytes: carried.bytes,
    raw_sha256: rawSha,
    carried_sha256: carriedSha,
    psi,
  };
  const sealed = sealEnvelope(record, { keyHex, keyHex2 });
  if (!sealed) return refuse("chamber", "seal_failed", { seats });
  const opened = openEnvelope(sealed, { keyHex, keyHex2 });
  if (!opened.ok || opened.obj.raw_sha256 !== rawSha || opened.obj.method !== carried.name) {
    return refuse("chamber", opened.reason || "open_mismatch", { seats });
  }

  const filed = fileReceipt({
    token: issued.token,
    action: DEMO_ACTION,
    host: DEMO_HOST,
    usd: quote.free ? 0 : (quote.amount_cents || 0) / 100,
    request_sha256: rawSha,
    result_sha256: carriedSha,
    note: "one",
    actor: agentId,
    evidence_ids: [sealed.sha256],
  });
  if (!filed.ok) return refuse("receipt", filed.reason || "file_failed", { seats });
  const accounting = verifyReceipt(filed.receipt);
  if (!accounting.ok) return refuse("payments", accounting.error || "bad_receipt", { seats });
  const row = receiptToRow(filed.receipt);
  if (!row) return refuse("payments", "no_row", { seats });

  return {
    ok: true,
    rider: {
      agent_id: verifiedId.claims.agent_id,
      rider_id: standing.receipt.rider_id,
      safeguards_hash: standing.receipt.safeguards_hash,
    },
    warrant: {
      warrant_id: issued.warrant.id,
      token: issued.token,
      host: DEMO_HOST,
      action: DEMO_ACTION,
    },
    seats,
    carried: { name: carried.name, bytes: carried.bytes, sha256: carriedSha },
    raw: { bytes: raw.length, sha256: rawSha },
    exactness,
    quote: { amount_cents: quote.amount_cents, free: quote.free },
    depot,
    psi,
    chamber: { sha256: sealed.sha256, v: sealed.v, opened: true },
    envelope: sealed,
    keys: { keyHex, keyHex2 },
    receipt: { id: filed.receipt.id, usd: filed.receipt.usd },
    payments: row,
  };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const result = await pass({});
  const view = {
    ok: result.ok,
    where: result.where || null,
    reason: result.reason || null,
    carried: result.carried || null,
    seats: (result.seats || []).map((s) => [s.name, s.ok, s.bytes ?? s.reason]),
    psi: result.psi || null,
  };
  process.stdout.write(`${JSON.stringify(view, null, 2)}\n`);
  process.exit(result.ok ? 0 : 1);
}
