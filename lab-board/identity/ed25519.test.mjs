import { test } from "node:test";
import assert from "node:assert/strict";
import { issueIdentity, verifyIdentity } from "./ed25519.mjs";

test("an expired identity is refused", () => {
  const token = issueIdentity({ agent_id: "lab-seat", ttl_seconds: -10 });
  assert.equal(verifyIdentity(token).reason, "expired");
});

test("an Ed25519 identity verifies and a flipped signature does not", () => {
  const token = issueIdentity({ agent_id: "lab-seat" });
  assert.equal(verifyIdentity(token).ok, true);
  const broken = { ...token, sig: token.sig.slice(0, -2) + (token.sig.endsWith("a") ? "b" : "a") };
  assert.equal(verifyIdentity(broken).ok, false);
});

test("issuing requires a real agent_id and a finite ttl", () => {
  assert.throws(() => issueIdentity({}), TypeError);
  assert.throws(() => issueIdentity({ agent_id: "" }), TypeError);
  assert.throws(() => issueIdentity({ agent_id: "   " }), TypeError);
  assert.throws(
    () => issueIdentity({ agent_id: "lab-seat", ttl_seconds: Number.NaN }),
    TypeError,
  );
});

test("malformed tokens fail closed instead of throwing", () => {
  assert.equal(verifyIdentity(null).reason, "malformed");
  assert.equal(verifyIdentity(undefined).reason, "malformed");
  assert.equal(verifyIdentity({}).reason, "malformed");
  assert.equal(
    verifyIdentity({ body: "x", sig: "y", public_key: "z" }).reason,
    "malformed",
  );
  const token = issueIdentity({ agent_id: "lab-seat" });
  const otherBody = Buffer.from(
    JSON.stringify({ agent_id: "other", exp: 4102444800, alg: "Ed25519" }),
  ).toString("base64url");
  assert.equal(
    verifyIdentity({ ...token, body: otherBody }).reason,
    "bad_signature",
  );
});
