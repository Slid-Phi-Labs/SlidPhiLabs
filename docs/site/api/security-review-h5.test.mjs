/** H5 (security review Dec 12, 2026): paid seats are not a spoofable header.
 * Fake secrets only. Tests: bare X-SPL-Seat headers give no seat, a valid
 * claim does, an HMAC-signed seat does, warrant paid follows the verified
 * seat, and the server-boundary strip removes seat headers. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { identityFromReq, meterSnapshot } from "./lib/usage-meter.mjs";
import { signSeat } from "./lib/spl-box-gate.js";
import { stripSeatHeaders, verifiedSeat } from "./lib/verified-seat.mjs";
import { signClaim } from "./lib/x402-claim.mjs";
import { toolGate } from "./lib/tool-gate.mjs";
import { issueWarrant } from "./lib/warrant.mjs";
import receiptHandler from "./warrant/receipt.js";

process.env.X402_CLAIM_SECRET = "h5-fake-claim-secret";
process.env.SPL_SEAT_SECRET = "h5-fake-seat-secret";
process.env.USAGE_IDENTITY_SECRET = "h5-fake-identity-secret";

const GB = 1024 * 1024 * 1024;

test("H5: spoofed X-SPL-Seat header gives no paid seat", () => {
  const id = identityFromReq(
    { headers: { "x-spl-seat": "pcc-pro", "x-spl-seat-id": "attacker-1", "x-forwarded-for": "203.0.113.7" } },
    { day: "2026-01-15" }
  );
  assert.notEqual(id.via, "seat");
  assert.ok(!id.key.startsWith("seat:"));
  const snap = meterSnapshot(
    { headers: { "x-spl-seat": "pcc-pro", "x-spl-seat-id": "attacker-1", "x-forwarded-for": "203.0.113.7" } },
    0
  );
  assert.ok(snap.included_bytes <= GB, `spoofed seat must not get 100GB, got ${snap.included_bytes}`);
  assert.notEqual(snap.identity, "paid");
});

test("H5: valid claim token grants the seat; forged claim does not", () => {
  const claim = signClaim({ order_id: "ord-h5", sku: "pcc-pro", email: null });
  assert.equal(claim.ok, true);
  const id = identityFromReq({ headers: { authorization: `Bearer ${claim.token}` } }, { day: "2026-01-15" });
  assert.equal(id.key, "seat:pcc-pro:ord-h5");
  assert.equal(id.via, "seat");
  const snap = meterSnapshot({ headers: { authorization: `Bearer ${claim.token}` } }, 0);
  assert.equal(snap.identity, "paid");
  assert.ok(snap.included_bytes >= 100 * GB, `claim seat included ${snap.included_bytes}`);
  // Tampered claim signature: no seat.
  const parts = claim.token.split(".");
  const bad = `spl1.${parts[1]}.${"A".repeat(parts[2].length)}`;
  const badId = identityFromReq({ headers: { authorization: `Bearer ${bad}` } }, { day: "2026-01-15" });
  assert.notEqual(badId.via, "seat");
});

test("H5: HMAC-signed seat grants the seat; wrong signature does not", () => {
  const sig = signSeat("pcc-pro", "seat-9");
  const id = identityFromReq(
    { headers: { "x-spl-seat": "pcc-pro", "x-spl-seat-id": "seat-9", "x-spl-seat-sig": sig } },
    { day: "2026-01-15" }
  );
  assert.equal(id.key, "seat:pcc-pro:seat-9");
  const wrong = identityFromReq(
    { headers: { "x-spl-seat": "pcc-pro", "x-spl-seat-id": "seat-9", "x-spl-seat-sig": "0".repeat(64) } },
    { day: "2026-01-15" }
  );
  assert.notEqual(wrong.via, "seat");
  // Signature for a different seat id does not transfer.
  const other = identityFromReq(
    { headers: { "x-spl-seat": "pcc-pro", "x-spl-seat-id": "seat-10", "x-spl-seat-sig": sig } },
    { day: "2026-01-15" }
  );
  assert.notEqual(other.via, "seat");
});

test("H5: arbitrary Bearer key is a tool marker, never a seat", () => {
  const req = {
    headers: {
      authorization: "Bearer abcdefgh",
      "x-spl-seat": "pcc-pro",
      "x-spl-seat-id": "attacker-1",
      "x-forwarded-for": "203.0.113.8",
    },
  };
  assert.equal(toolGate(req).ok, true);
  assert.equal(toolGate(req).via, "key");
  assert.notEqual(identityFromReq(req, { day: "2026-01-15" }).via, "seat");
});

test("H5: stripSeatHeaders removes seat headers, keeps auth/owner headers", () => {
  const h = {
    "x-spl-seat": "pcc-pro",
    "X-SPL-Seat-Id": "x",
    "x-spl-seat-sig": "y",
    authorization: "Bearer abc",
    "x-spl-owner-token": "owner",
  };
  stripSeatHeaders(h);
  assert.equal(h["x-spl-seat"], undefined);
  assert.equal(h["X-SPL-Seat-Id"], undefined);
  assert.equal(h["x-spl-seat-sig"], undefined);
  assert.equal(h.authorization, "Bearer abc");
  assert.equal(h["x-spl-owner-token"], "owner");
});

test("H5: verifiedSeat prefers the claim over a conflicting spoofed header", () => {
  const claim = signClaim({ order_id: "ord-h5b", sku: "chamber-year", email: null });
  const seat = verifiedSeat({
    headers: {
      authorization: `Bearer ${claim.token}`,
      "x-spl-seat": "pcc-pro",
      "x-spl-seat-id": "attacker-1",
    },
  });
  assert.equal(seat.ok, true);
  assert.equal(seat.sku, "chamber-year");
  assert.equal(seat.via, "claim");
});

// ---- warrant routes: paid follows the verified seat ----

function mockRes() {
  const headers = {};
  let body = "";
  return {
    res: {
      statusCode: 200,
      setHeader(k, v) { headers[k.toLowerCase()] = String(v); },
      end(d) { if (d !== undefined) body += String(d); },
    },
    json() { return JSON.parse(body); },
  };
}

test("H5: warrant receipts — spoofed seat hits the free cap, verified claim does not", async () => {
  const dir = mkdtempSync(join(tmpdir(), "h5-warrant-"));
  process.env.WARRANT_DIR = dir;
  process.env.WARRANT_SECRET = "h5-fake-warrant-secret-0123456789";
  let n = 0;
  const mk = () => {
    n += 1;
    const rider = { agent_id: `agent-h5-${n}`, operator_id: `op-h5-${n}` };
    const out = issueWarrant({ rider, actions: ["invoke"], allow_hosts: ["example.com"], max_usd: 100, max_calls: 20, ttl_seconds: 3600, paid: false });
    assert.equal(out.ok, true, JSON.stringify(out));
    return out.token;
  };
  const callReceipt = async (token, headers) => {
    const m = mockRes();
    await receiptHandler(
      { method: "POST", headers, body: { warrant: token, action: "invoke", host: "example.com", usd: 0 } },
      m.res
    );
    return m;
  };
  // Spoofed header: free cap of 10 receipts/day, 11th is 402.
  const spoofToken = mk();
  const spoofHeaders = { "x-spl-seat": "warrant-addon" };
  let last;
  for (let i = 0; i < 11; i++) last = await callReceipt(spoofToken, spoofHeaders);
  assert.equal(last.res.statusCode, 402, JSON.stringify(last.json()));
  assert.equal(last.json().error, "free_receipt_cap");
  // Verified claim (warrant-addon sku): no free cap within 11 receipts.
  const claim = signClaim({ order_id: "ord-h5w", sku: "warrant-addon", email: null });
  const claimToken = mk();
  const claimHeaders = { authorization: `Bearer ${claim.token}` };
  let lastClaim;
  for (let i = 0; i < 11; i++) lastClaim = await callReceipt(claimToken, claimHeaders);
  assert.equal(lastClaim.res.statusCode, 201, JSON.stringify(lastClaim.json()));
  // A claim for a non-warrant sku does not mark paid either.
  const other = signClaim({ order_id: "ord-h5x", sku: "pcc-pro", email: null });
  const otherToken = mk();
  let lastOther;
  for (let i = 0; i < 11; i++) {
    lastOther = await callReceipt(otherToken, { authorization: `Bearer ${other.token}` });
  }
  assert.equal(lastOther.res.statusCode, 402);
});
