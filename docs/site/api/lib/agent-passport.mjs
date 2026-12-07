// Agent passport: projection only over a signed agent card + warrant ref.
// No new token format, no crypto verification (verify cards/warrants at their
// owners); digest binds the projection for transport. Pure; never throws.
import { createHash } from "node:crypto";

export const PASSPORT_VERSION = 1;

function canonical(v) {
  if (v === null || v === undefined) return "null";
  if (Array.isArray(v)) return `[${v.map(canonical).join(",")}]`;
  if (typeof v === "object")
    return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canonical(v[k])}`).join(",")}}`;
  return JSON.stringify(v);
}

export function buildPassport({ card, warrant, rider_jti = null } = {}) {
  if (!card || typeof card !== "object" || !card.agent_id || !card.pk)
    return { ok: false, reason: "missing_card" };
  const passport = {
    v: PASSPORT_VERSION,
    agent_id: String(card.agent_id),
    ring_id: card.ring_id ?? null,
    caps: Array.isArray(card.caps) ? [...card.caps] : [],
    card_expires_at: card.expires_at ?? null,
    warrant_ref: warrant ? { id: warrant.id ?? null, exp: warrant.exp ?? null } : null,
    rider_jti: rider_jti ?? (warrant ? warrant.rider_jti ?? null : null),
    chain: Array.isArray(warrant?.chain) ? warrant.chain : [],
  };
  passport.digest = createHash("sha256").update(canonical(passport), "utf8").digest("hex");
  return { ok: true, passport };
}

export function verifyPassportDigest(passport) {
  if (!passport || typeof passport !== "object" || !passport.digest)
    return { ok: false, reason: "missing_digest" };
  const { digest, ...rest } = passport;
  const got = createHash("sha256").update(canonical(rest), "utf8").digest("hex");
  return got === digest ? { ok: true, passport } : { ok: false, reason: "digest_mismatch" };
}
