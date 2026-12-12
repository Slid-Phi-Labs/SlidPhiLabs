import { test } from "node:test";
import assert from "node:assert/strict";
import { buildPassport, verifyPassportDigest } from "./agent-passport.mjs";

const card = { agent_id: "a1", pk: "pk", ring_id: "r1", caps: ["chat"], expires_at: "2099-01-01T00:00:00Z" };
const warrant = { id: "wrt_1", exp: 9999999999, rider_jti: "j1", chain: [{ actor: "op", mode: "self" }] };

test("allowed: passport projects card+warrant and digest verifies", () => {
  const r = buildPassport({ card, warrant });
  assert.equal(r.ok, true);
  assert.equal(r.passport.warrant_ref.id, "wrt_1");
  assert.equal(verifyPassportDigest(r.passport).ok, true);
});

test("declined: tampered passport and missing card fail closed", () => {
  const r = buildPassport({ card, warrant });
  assert.equal(verifyPassportDigest({ ...r.passport, caps: ["spend"] }).ok, false);
  assert.equal(buildPassport({}).ok, false);
  assert.equal(buildPassport({ card: { agent_id: "x" } }).reason, "missing_card");
});
