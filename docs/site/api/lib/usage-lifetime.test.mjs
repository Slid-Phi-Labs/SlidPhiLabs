/** Usage meter lifetime tests. Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE. */
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  identityFromReq,
  identityDay,
  readUsage,
  addUsage,
  meterSnapshot,
  monthKey,
  ANON_KEY,
  ANON_INCLUDED_BYTES,
} from "./usage-meter.mjs";
import { FREE_BYTES } from "../suite-pricing.js";
import { signSeat } from "./spl-box-gate.js";

process.env.SPL_SEAT_SECRET = "h5-fake-seat-secret";
const seatHeaders = () => ({
  "x-spl-seat": "pcc-pro",
  "x-spl-seat-id": "seat-1",
  "x-spl-seat-sig": signSeat("pcc-pro", "seat-1"),
});

process.env.AUTH_DIR = mkdtempSync(join(tmpdir(), "usage-lifetime-test-"));
process.env.USAGE_IDENTITY_SECRET = "test-identity-secret";

const ipReq = (ip) => ({ headers: { "x-forwarded-for": ip } });

test("Cloudflare visitor address is used, and a forged one is not", () => {
  const visitor = "203.0.113.50";
  const throughCloudflare = identityFromReq({
    headers: {
      "x-forwarded-for": "198.51.100.9",
      "cf-connecting-ip": visitor,
      "cf-ray": "abc-IAD",
      "fly-client-ip": "104.21.81.91",
    },
  });
  assert.equal(throughCloudflare.key, identityFromReq(ipReq(visitor)).key);

  const direct = identityFromReq({
    headers: {
      "cf-connecting-ip": visitor,
      "cf-ray": "forged",
      "fly-client-ip": "198.51.100.20",
    },
  });
  assert.equal(direct.key, identityFromReq(ipReq("198.51.100.20")).key);
  assert.notEqual(direct.key, throughCloudflare.key);
});

test("IP identity is HMAC-bound, persistent across days (L7), and never carries the raw IP", () => {
  const today = identityDay();
  const id = identityFromReq(ipReq("203.0.113.7"));
  assert.match(id.key, /^iph:[0-9a-f]{32}$/);
  assert.ok(!id.key.includes("203.0.113.7"), "raw IP must not appear in the key");
  assert.equal(identityFromReq(ipReq("203.0.113.7")).key, id.key);
  assert.equal(id.day, today);
  // L7: same header, next day -> SAME bucket (the free allowance is
  // lifetime, not daily — it must not reset at midnight).
  const tomorrow = identityDay(new Date(Date.now() + 86400 * 1000));
  assert.notEqual(tomorrow, today);
  const persisted = identityFromReq(ipReq("203.0.113.7"), { day: tomorrow });
  assert.equal(persisted.key, id.key);
  assert.ok(!persisted.key.includes("203.0.113.7"));
});

test("free IP quota is enforced in the lifetime bucket (L7)", () => {
  const req = ipReq("203.0.113.7");
  const id = identityFromReq(req);
  addUsage(id.key, FREE_BYTES);
  assert.equal(readUsage(id.key).bytes, FREE_BYTES);
  const snap = meterSnapshot(req, 1);
  assert.equal(snap.over, true);
  assert.equal(snap.would_charge.free, false);
  assert.equal(snap.window, "lifetime-per-address");
  // The same usage is still counted "tomorrow": no midnight reset.
  const snapTomorrow = meterSnapshot(req, 1);
  assert.equal(snapTomorrow.used_bytes, FREE_BYTES);
  assert.equal(snapTomorrow.over, true);
});

test("different IPs are isolated, seats stay monthly", () => {
  const a = identityFromReq(ipReq("198.51.100.9"));
  const b = identityFromReq(ipReq("198.51.100.10"));
  assert.notEqual(a.key, b.key);
  assert.equal(readUsage(b.key).bytes, 0);
  addUsage(a.key, 10);
  assert.equal(readUsage(b.key).bytes, 0);
  const seat = identityFromReq({
    headers: seatHeaders(),
  });
  assert.equal(seat.key, "seat:pcc-pro:seat-1");
  // Seat ledgers stay month-scoped: a fresh month reads zero without any writes.
  const nextMonth = monthKey(new Date(Date.now() + 32 * 86400 * 1000));
  assert.equal(readUsage(seat.key, nextMonth).bytes, 0);
  const snap = meterSnapshot(
    { headers: seatHeaders() },
    0
  );
  assert.equal(snap.window, "calendar_month");
  assert.equal(snap.identity, "paid");
});

test("headerless requests share one low anon bucket", () => {
  const id = identityFromReq({ headers: {} });
  assert.equal(id.key, ANON_KEY);
  assert.equal(id.via, "anon");
  assert.equal(ANON_INCLUDED_BYTES, 10 * 1024 * 1024);
  const snap = meterSnapshot({ headers: {} }, 11 * 1024 * 1024);
  assert.equal(snap.identity, "anon");
  assert.equal(snap.included_bytes, ANON_INCLUDED_BYTES);
  assert.equal(snap.over, true);
});
