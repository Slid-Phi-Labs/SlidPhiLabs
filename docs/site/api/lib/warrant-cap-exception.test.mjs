import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";

process.env.WARRANT_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "warrant-cx-"));
process.env.WARRANT_SECRET = "test-warrant-secret-32bytes-min";
const { issueWarrant, verifyWarrant, issueWarrantCapException } = await import("./warrant.mjs");

test("warrant verify honors a signed cap exception and refuses a tampered one", () => {
  const issued = issueWarrant({ demo: true, max_usd: 1, max_calls: 5, ttl_seconds: 600 });
  assert.equal(issued.ok, true);
  assert.equal(verifyWarrant(issued.token, { action: "invoke", usd: 2 }).reason, "usd_exhausted");
  const cx = issueWarrantCapException({ warrant_id: issued.warrant.id, extra_usd: 2, approver: "op1", ttl_seconds: 300 });
  assert.equal(cx.ok, true);
  const withCx = verifyWarrant(issued.token, { action: "invoke", usd: 2, cap_exception: cx.token });
  assert.equal(withCx.ok, true); assert.equal(withCx.cap_exception_applied, true);
  assert.equal(verifyWarrant(issued.token, { action: "invoke", usd: 2, cap_exception: cx.token + "z" }).ok, false);
  // Exception never widens actions/hosts.
  assert.equal(verifyWarrant(issued.token, { action: "spend", usd: 0.1, cap_exception: cx.token }).reason, "action_not_allowed");
});
