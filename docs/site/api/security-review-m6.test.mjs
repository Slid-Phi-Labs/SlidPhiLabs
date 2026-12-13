/** M6 tests (security review Dec 12, 2026): warrant release
 * requires the warrant token, and the warrant lock refuses rather
 * than steals under contention (stale locks alone are reclaimed).
 * Fake secrets, tmp dirs only. */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "m6-warrant-"));
const savedEnv = { ...process.env };

before(() => {
  process.env.WARRANT_DIR = dir;
  process.env.WARRANT_SECRET = "test-warrant-secret-m6-long-enough";
});
after(() => { process.env = { ...savedEnv }; });

const { issueWarrant, reserveWarrant, releaseReservation, revokeWarrant, verifyWarrant } = await import("./lib/warrant.mjs");
const releaseHandler = (await import("./warrant/release.js")).default;

function mockRes() {
  let body = "";
  return {
    res: { statusCode: 200, headers: {}, setHeader(k, v) { this.headers[String(k).toLowerCase()] = String(v); }, end(d) { if (d !== undefined) body += String(d); } },
    json: () => JSON.parse(body),
  };
}
const callRelease = async (req) => {
  const m = mockRes();
  await releaseHandler(req, m.res);
  return { status: m.res.statusCode, json: m.json() };
};

function freshWarrant() {
  const issued = issueWarrant({ demo: true, max_usd: 10, max_calls: 50, ttl_seconds: 900 });
  assert.equal(issued.ok, true);
  return issued;
}

test("M6: release without a token, or with another warrant's token, refuses and keeps the hold", () => {
  const a = freshWarrant();
  const b = freshWarrant();
  const rsv = reserveWarrant({ token: a.token, host: "www.slidphilabs.com", action: "invoke", usd: 1.5 });
  assert.equal(rsv.ok, true);

  const noToken = releaseReservation(rsv.reservation.id);
  assert.equal(noToken.ok, false);
  assert.equal(noToken.reason, "warrant_required");
  const wrong = releaseReservation(rsv.reservation.id, { token: b.token });
  assert.equal(wrong.ok, false);
  assert.equal(wrong.reason, "warrant_mismatch");
  // The hold is intact: budget still reserved.
  const w = verifyWarrant(a.token, { host: "www.slidphilabs.com", action: "invoke" });
  assert.equal(w.warrant.remaining_usd, 8.5);

  const ok = releaseReservation(rsv.reservation.id, { token: a.token });
  assert.equal(ok.ok, true);
  assert.equal(ok.warrant.remaining_usd, 10);
  // Double release is refused.
  assert.equal(releaseReservation(rsv.reservation.id, { token: a.token }).reason, "reservation_released");
});

test("M6: release with a revoked token is refused", () => {
  const a = freshWarrant();
  const rsv = reserveWarrant({ token: a.token, host: "www.slidphilabs.com", action: "invoke", usd: 0.5 });
  assert.equal(rsv.ok, true);
  assert.equal(revokeWarrant(a.token).ok, true);
  const out = releaseReservation(rsv.reservation.id, { token: a.token });
  assert.equal(out.ok, false);
  assert.equal(out.reason, "revoked");
});

test("M6: internal:true releases the server's own hold without a token (auditable bypass)", () => {
  const a = freshWarrant();
  const rsv = reserveWarrant({ token: a.token, host: "www.slidphilabs.com", action: "invoke", usd: 0.5 });
  assert.equal(rsv.ok, true);
  assert.equal(releaseReservation(rsv.reservation.id, { internal: true }).ok, true);
});

test("M6: HTTP release requires the token — 401 without, 403 with the wrong one, 200 with the matching one", async () => {
  const a = freshWarrant();
  const b = freshWarrant();
  const rsv = reserveWarrant({ token: a.token, host: "www.slidphilabs.com", action: "invoke", usd: 0.5 });
  assert.equal(rsv.ok, true);
  const base = { method: "POST", query: {}, url: "/api/warrant/release" };

  const noToken = await callRelease({ ...base, headers: {}, body: { reservation_id: rsv.reservation.id } });
  assert.equal(noToken.status, 401);
  const wrong = await callRelease({ ...base, headers: { "x-agent-warrant": b.token }, body: { reservation_id: rsv.reservation.id } });
  assert.equal(wrong.status, 403);
  const ok = await callRelease({ ...base, headers: { "x-agent-warrant": a.token }, body: { reservation_id: rsv.reservation.id } });
  assert.equal(ok.status, 200, JSON.stringify(ok.json).slice(0, 200));
  assert.equal(ok.json.ok, true);
});

test("M6: fresh lock is NOT stolen — contention returns lock_timeout and the lock survives", async () => {
  const a = freshWarrant();
  const locksDir = path.join(dir, "locks");
  fs.mkdirSync(locksDir, { recursive: true });
  const lockFile = path.join(locksDir, `w-${a.warrant.id}.lock`);
  fs.writeFileSync(lockFile, "other-owner");
  const start = Date.now();
  const out = reserveWarrant({ token: a.token, host: "www.slidphilabs.com", action: "invoke", usd: 0.5 });
  const elapsed = Date.now() - start;
  assert.equal(out.ok, false);
  assert.equal(out.reason, "lock_timeout");
  assert.ok(elapsed >= 4500 && elapsed < 15000, `waited ${elapsed}ms`);
  assert.equal(fs.existsSync(lockFile), true, "fresh lock must survive contention");
  assert.equal(fs.readFileSync(lockFile, "utf8"), "other-owner");
  fs.unlinkSync(lockFile);
});

test("M6: stale lock (crashed holder) is reclaimed and the operation succeeds", () => {
  const a = freshWarrant();
  const locksDir = path.join(dir, "locks");
  fs.mkdirSync(locksDir, { recursive: true });
  const lockFile = path.join(locksDir, `w-${a.warrant.id}.lock`);
  fs.writeFileSync(lockFile, "crashed-owner");
  const old = Date.now() / 1000 - 120;
  fs.utimesSync(lockFile, old, old);
  const out = reserveWarrant({ token: a.token, host: "www.slidphilabs.com", action: "invoke", usd: 0.5 });
  assert.equal(out.ok, true, JSON.stringify(out).slice(0, 200));
  assert.equal(fs.existsSync(lockFile), false, "reclaimed lock is released after the operation");
});
