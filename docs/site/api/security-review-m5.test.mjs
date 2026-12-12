/** M5 tests (security review Dec 12, 2026): one required secret
 * per purpose; fail closed when unset; no on-disk generation.
 * No real secrets: fake values only, tmp dirs only. */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createHmac } from "node:crypto";

const authDir = fs.mkdtempSync(path.join(os.tmpdir(), "m5-auth-"));
const warrantDir = fs.mkdtempSync(path.join(os.tmpdir(), "m5-warrant-"));
const savedEnv = { ...process.env };

before(() => {
  process.env.AUTH_DIR = authDir;
  process.env.WARRANT_DIR = warrantDir;
  delete process.env.AUTH_SECRET;
  delete process.env.LICENSE_HMAC_SECRET;
  delete process.env.WARRANT_SECRET;
  delete process.env.SPL_SEAT_SECRET;
  delete process.env.X402_CLAIM_SECRET;
  delete process.env.STRIPE_SECRET_KEY;
  delete process.env.STRIPE_RESTRICTED_KEY;
  delete process.env.CLAIM_HMAC_SECRET;
});
after(() => { process.env = { ...savedEnv }; });

const { claimSecret, signClaim, verifyClaim } = await import("./lib/x402-claim.mjs");
const { signup, login } = await import("./lib/lab-auth.mjs");
const { issueWarrant, verifyWarrant } = await import("./lib/warrant.mjs");
const { signSeat, seatOk } = await import("./lib/spl-box-gate.js");

test("M5: claim secret is X402_CLAIM_SECRET only — Stripe/restricted/legacy keys never substitute", () => {
  process.env.STRIPE_SECRET_KEY = "sk_live_would_have_signed_before";
  process.env.STRIPE_RESTRICTED_KEY = "rk_live_would_have_signed_before";
  process.env.CLAIM_HMAC_SECRET = "legacy-claim-hmac-secret";
  assert.equal(claimSecret(), "");
  assert.equal(signClaim({ order_id: "o1", sku: "s" }).error, "claim_secret_missing");
  assert.equal(verifyClaim("spl1.a.b").error, "claim_secret_missing");
  delete process.env.STRIPE_SECRET_KEY;
  delete process.env.STRIPE_RESTRICTED_KEY;
  delete process.env.CLAIM_HMAC_SECRET;

  process.env.X402_CLAIM_SECRET = "test-claim-secret-m5-only";
  const s = signClaim({ order_id: "o2", sku: "s" });
  assert.equal(s.ok, true);
  // Rotating the Stripe key must not change claim verification.
  process.env.STRIPE_SECRET_KEY = "sk_live_rotated";
  assert.equal(verifyClaim(s.token).ok, true);
  delete process.env.STRIPE_SECRET_KEY;
  delete process.env.X402_CLAIM_SECRET;
});

test("M5: lab auth fails closed without AUTH_SECRET — no LICENSE fallback, no on-disk generation", async () => {
  process.env.LICENSE_HMAC_SECRET = "license-shared-secret-long-enough";
  await assert.rejects(() => signup({ email: "a@example.com", password: "password123" }), /AUTH_SECRET/);
  delete process.env.LICENSE_HMAC_SECRET;
  assert.equal(fs.existsSync(path.join(authDir, "auth-secret.txt")), false, "no secret file may be generated");

  process.env.AUTH_SECRET = "short";
  await assert.rejects(() => signup({ email: "b@example.com", password: "password123" }), /AUTH_SECRET/);
  delete process.env.AUTH_SECRET;

  process.env.AUTH_SECRET = "test-auth-secret-m5-long-enough";
  const created = await signup({ email: "c@example.com", password: "password123" });
  assert.ok(created.token);
  assert.equal((await login({ email: "c@example.com", password: "password123" })).user.email, "c@example.com");
  assert.equal(fs.existsSync(path.join(authDir, "auth-secret.txt")), false);
  delete process.env.AUTH_SECRET;
});

test("M5: warrants fail closed without WARRANT_SECRET — no on-disk generation", () => {
  assert.throws(() => issueWarrant({ demo: true, max_usd: 1, ttl_seconds: 120 }), /WARRANT_SECRET/);
  assert.throws(() => verifyWarrant("w1.anything.anything", { action: "invoke" }), /WARRANT_SECRET/);
  assert.equal(fs.existsSync(path.join(warrantDir, "secret.txt")), false, "no secret file may be generated");

  process.env.WARRANT_SECRET = "test-warrant-secret-m5-long-enough";
  const issued = issueWarrant({ demo: true, max_usd: 1, ttl_seconds: 120 });
  assert.equal(issued.ok, true);
  assert.equal(verifyWarrant(issued.token, { host: "www.slidphilabs.com", action: "invoke" }).ok, true);
  assert.equal(fs.existsSync(path.join(warrantDir, "secret.txt")), false);
  delete process.env.WARRANT_SECRET;
});

test("M5: seat signatures use SPL_SEAT_SECRET only — the claim secret must not mint seats", () => {
  process.env.X402_CLAIM_SECRET = "test-claim-secret-m5-only";
  assert.equal(signSeat("chamber-month", "seat-1"), "");
  const claimSigned = createHmac("sha256", process.env.X402_CLAIM_SECRET).update("chamber-month:seat-1").digest("hex");
  assert.equal(seatOk({ headers: { "x-spl-seat": "chamber-month", "x-spl-seat-id": "seat-1", "x-spl-seat-sig": claimSigned } }).ok, false);
  delete process.env.X402_CLAIM_SECRET;

  process.env.SPL_SEAT_SECRET = "test-seat-secret-m5-only";
  const sig = signSeat("chamber-month", "seat-1");
  assert.match(sig, /^[0-9a-f]{64}$/);
  assert.equal(seatOk({ headers: { "x-spl-seat": "chamber-month", "x-spl-seat-id": "seat-1", "x-spl-seat-sig": sig } }).ok, true);
  // A signature minted under the claim secret still does not open the seat.
  assert.equal(seatOk({ headers: { "x-spl-seat": "chamber-month", "x-spl-seat-id": "seat-1", "x-spl-seat-sig": claimSigned } }).ok, false);
  delete process.env.SPL_SEAT_SECRET;
});
