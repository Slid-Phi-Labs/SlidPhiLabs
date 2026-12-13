/** L7 (security review Dec 12, 2026): the "1 GB free once per IP" meter
 * reset daily because the IP identity key was day-scoped
 * (`iph:<day>:<hmac(day|ip)>`), so the allowance could be re-harvested
 * every midnight. The key is now persistent (`iph:<hmac(ip)>`) and the
 * snapshot window reports the documented lifetime window. These tests use
 * an isolated AUTH_DIR + secret and simulate "tomorrow" via the `now`
 * opt, so they prove persistence without waiting a day. A genuinely new
 * IP still gets its first free GB.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  identityFromReq,
  readUsage,
  addUsage,
  meterSnapshot,
} from "./lib/usage-meter.mjs";
import { FREE_BYTES, FREE_WINDOW } from "./suite-pricing.js";

process.env.AUTH_DIR = mkdtempSync(join(tmpdir(), "l7-meter-"));
process.env.USAGE_IDENTITY_SECRET = "l7-fake-identity-secret";

const ipReq = (ip) => ({ headers: { "fly-client-ip": ip } });
const TODAY = new Date("2026-12-12T12:00:00Z");
const TOMORROW = new Date("2026-12-13T12:00:00Z");

test("L7 the same IP keeps one bucket across midnight; usage is never reset", () => {
  const today = identityFromReq(ipReq("203.0.113.7"), { now: TODAY });
  const tomorrow = identityFromReq(ipReq("203.0.113.7"), { now: TOMORROW });
  assert.equal(today.key, tomorrow.key);
  assert.match(today.key, /^iph:[0-9a-f]{32}$/);
  assert.ok(!today.key.includes("203.0.113.7"));
  addUsage(today.key, FREE_BYTES);
  assert.equal(readUsage(tomorrow.key).bytes, FREE_BYTES, "yesterday's usage must still count tomorrow");
  addUsage(tomorrow.key, 1024);
  assert.equal(readUsage(today.key).bytes, FREE_BYTES + 1024);
});

test("L7 a fresh IP still gets its first free GB; an exhausted IP stays exhausted", () => {
  const fresh = ipReq("198.51.100.77");
  const snap = meterSnapshot(fresh, 512 * 1024 * 1024);
  assert.equal(snap.over, false, "0.5 GB for a new IP is inside the free allowance");
  assert.equal(snap.window, FREE_WINDOW);
  assert.equal(snap.free_gb, 1);
  const exhausted = identityFromReq(ipReq("203.0.113.7"), { now: TOMORROW });
  const snap2 = meterSnapshot(ipReq("203.0.113.7"), 1);
  void exhausted;
  assert.equal(snap2.over, true, "the IP that used its GB yesterday is still over today");
  assert.equal(snap2.window, FREE_WINDOW);
});

test("L7 different IPs stay isolated under persistent keys", () => {
  const a = identityFromReq(ipReq("198.51.100.9"), { now: TODAY });
  const b = identityFromReq(ipReq("198.51.100.10"), { now: TOMORROW });
  assert.notEqual(a.key, b.key);
});
