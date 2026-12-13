/** L1 (security review Dec 12, 2026): token comparisons are constant-time.
 * spl-box-gate.js seatOk and agent-messaging.mjs ack() compared HMAC hex
 * with === / !==. Both now use crypto.timingSafeEqual behind a
 * length-guarded safeEqual (the established admin-auth/verified-seat
 * pattern). Constant-time-ness itself is a code property, proven by
 * inspection of the timingSafeEqual call; these tests prove the behavior
 * contract that makes it safe: correct sigs still pass, wrong sigs are
 * refused, and a wrong-LENGTH sig is a plain refusal, never the
 * exception timingSafeEqual throws on unequal buffers. Fake secrets only.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { signSeat, seatOk } from "./lib/spl-box-gate.js";
import { createMessenger, signDigest, digestEnvelope } from "./lib/agent-messaging.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));

function seatReq(sig) {
  return { headers: { "x-spl-seat": "chamber-month", "x-spl-seat-id": "seat-1", "x-spl-seat-sig": sig } };
}

test("L1 seatOk: correct signature passes, wrong and wrong-length signatures refuse without throwing", () => {
  process.env.SPL_SEAT_SECRET = "l1-fake-seat-secret";
  const good = signSeat("chamber-month", "seat-1");
  assert.equal(good.length, 64);
  assert.equal(seatOk(seatReq(good)).ok, true);
  const wrong = good.slice(0, -1) + (good.endsWith("0") ? "1" : "0");
  assert.equal(seatOk(seatReq(wrong)).ok, false);
  assert.equal(seatOk(seatReq("abc")).ok, false, "short sig must refuse, not throw");
  assert.equal(seatOk(seatReq(good + "00")).ok, false, "long sig must refuse, not throw");
  assert.equal(seatOk(seatReq("")).ok, false);
  delete process.env.SPL_SEAT_SECRET;
});

test("L1 ack: correct HMAC passes, tampered and wrong-length sigs refuse with bad_signature", () => {
  const keys = new Map([["rider-a", "l1-fake-messaging-secret"]]);
  const fields = { from_rider: "rider-a", to_rider: "rider-b", offer: { sku: "gc-day", amount_cents: 100 }, nonce: "l1-n1" };
  const m = createMessenger({ keys });
  const draft = m.draft(fields);
  assert.equal(draft.ok, true);
  const env = { ...draft.envelope, sig: signDigest(draft.envelope.digest, "l1-fake-messaging-secret") };
  assert.equal(m.ack(env).ok, true);
  const tampered2 = { ...draft.envelope, sig: env.sig.slice(0, -1) + (env.sig.endsWith("0") ? "1" : "0") };
  const r1 = createMessenger({ keys }).ack(tampered2);
  assert.equal(r1.ok, false);
  assert.equal(r1.reason, "bad_signature");
  const short = { ...draft.envelope, sig: "abcd" };
  const r2 = createMessenger({ keys }).ack(short);
  assert.equal(r2.ok, false);
  assert.equal(r2.reason, "bad_signature", "short sig must refuse, not throw");
  const long = { ...draft.envelope, sig: env.sig + "00" };
  const r3 = createMessenger({ keys }).ack(long);
  assert.equal(r3.ok, false);
  assert.equal(r3.reason, "bad_signature");
  void digestEnvelope;
});

test("L1 regression guard: both compares go through timingSafeEqual", () => {
  for (const f of ["lib/spl-box-gate.js", "lib/agent-messaging.mjs"]) {
    const src = readFileSync(join(HERE, f), "utf8");
    assert.ok(src.includes("timingSafeEqual"), `${f} must use timingSafeEqual`);
  }
  assert.ok(!readFileSync(join(HERE, "lib/spl-box-gate.js"), "utf8").includes("sig === want"));
  assert.ok(!readFileSync(join(HERE, "lib/agent-messaging.mjs"), "utf8").includes("envelope.sig !=="));
});
