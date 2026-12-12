import { test } from "node:test";
import assert from "node:assert/strict";
import {
  issueIdentity,
  verifyIdentity,
  silentErrors,
  observeCall,
  warrantVerify,
  mcpListTools,
  mcpCall,
  SdkError,
} from "./index.mjs";

test("sdk re-exports a working identity roundtrip", () => {
  const id = issueIdentity({ agent_id: "lab-sdk" });
  assert.equal(verifyIdentity(id).ok, true);
});

test("sdk refuses tampered and expired identities", () => {
  const good = issueIdentity({ agent_id: "lab-sdk" });
  const signature = Buffer.from(good.sig, "base64url");
  signature[0] ^= 1;
  const tampered = { ...good, sig: signature.toString("base64url") };
  assert.equal(verifyIdentity(tampered).reason, "bad_signature");
  const stale = issueIdentity({ agent_id: "lab-sdk", ttl_seconds: -10 });
  assert.equal(verifyIdentity(stale).reason, "expired");
});

test("sdk re-exports the silent-error rules", () => {
  assert.equal(
    silentErrors("const price = 1.25").some((row) => row.rule === "money-float"),
    true,
  );
  assert.equal(silentErrors("const priceCents = 125").length, 0);
});

test("sdk contract: token and verify result shapes are stable", () => {
  const id = issueIdentity({ agent_id: "lab-sdk" });
  assert.equal(typeof id.body, "string");
  assert.equal(typeof id.sig, "string");
  assert.equal(typeof id.public_key, "string");
  const result = verifyIdentity(id);
  assert.equal(result.ok, true);
  assert.equal(result.claims.agent_id, "lab-sdk");
  assert.equal(result.claims.alg, "Ed25519");
  assert.equal(typeof result.claims.exp, "number");
});

test("sdk observability: observeCall receipts carry no arguments", () => {
  const seen = [];
  const { value, receipt } = observeCall(
    "verifyIdentity",
    () => verifyIdentity(issueIdentity({ agent_id: "lab-sdk" })),
    { correlation_id: "test-corr-1", onReceipt: (r) => seen.push(r) },
  );
  assert.equal(value.ok, true);
  assert.equal(receipt.correlation_id, "test-corr-1");
  assert.equal(receipt.fn, "verifyIdentity");
  assert.equal(receipt.ok, true);
  assert.equal(typeof receipt.duration_ms, "number");
  assert.deepEqual(seen, [receipt]);
  assert.equal("body" in receipt, false);
  assert.equal("sig" in receipt, false);
});

test("sdk recovery: failed call is receipted, expired identity re-issues", () => {
  const seen = [];
  assert.throws(
    () =>
      observeCall("boom", () => {
        throw new Error("expected failure");
      }, { onReceipt: (r) => seen.push(r) }),
    /expected failure/,
  );
  assert.equal(seen[0].ok, false);
  assert.equal(seen[0].error, "expected failure");

  // Recovery path: an expired token is discarded, never repaired; a fresh
  // issue verifies. Re-running is safe because the SDK keeps no state.
  const stale = issueIdentity({ agent_id: "lab-sdk", ttl_seconds: -10 });
  assert.equal(verifyIdentity(stale).reason, "expired");
  const fresh = issueIdentity({ agent_id: "lab-sdk" });
  assert.equal(verifyIdentity(fresh).ok, true);
});

test("sdk warrantVerify: missing token and mocked HTTP", async () => {
  const missing = await warrantVerify({});
  assert.equal(missing.ok, false);
  assert.equal(missing.reason, "missing_warrant");

  const fetchImpl = async (_url, init) => {
    const body = JSON.parse(init.body);
    assert.equal(body.warrant, "w1.demo.sig");
    return {
      ok: true,
      json: async () => ({ valid: true, warrant: { id: "wrt_demo" } }),
    };
  };
  const ok = await warrantVerify({ warrant: "w1.demo.sig", fetchImpl });
  assert.equal(ok.ok, true);
  assert.equal(ok.valid, true);
  assert.equal(ok.warrant.id, "wrt_demo");
});

test("sdk MCP client: list + call with mocked fetch", async () => {
  const fetchImpl = async (_url, init) => {
    const body = JSON.parse(init.body);
    if (body.method === "tools/list") {
      return {
        ok: true,
        headers: { get: () => "application/json" },
        text: async () =>
          JSON.stringify({ jsonrpc: "2.0", id: body.id, result: { tools: [{ name: "spl_discover" }] } }),
      };
    }
    assert.equal(body.method, "tools/call");
    assert.equal(body.params.name, "spl_discover");
    return {
      ok: true,
      headers: { get: () => "application/json" },
      text: async () =>
        JSON.stringify({ jsonrpc: "2.0", id: body.id, result: { lead_product: "arn" } }),
    };
  };
  const listed = await mcpListTools({ fetchImpl });
  assert.equal(listed.ok, true);
  assert.equal(listed.tools[0].name, "spl_discover");
  const called = await mcpCall({ name: "spl_discover", arguments: {}, fetchImpl });
  assert.equal(called.ok, true);
  assert.equal(called.result.lead_product, "arn");
  await assert.rejects(
    () => mcpCall({ name: "" }),
    (err) => err instanceof SdkError && err.code === "missing_tool",
  );
});

test("sdk SdkError shape", () => {
  const err = new SdkError("demo_code", "demo message", { n: 1 });
  assert.equal(err.name, "SdkError");
  assert.equal(err.code, "demo_code");
  assert.equal(err.message, "demo message");
  assert.equal(err.details.n, 1);
});

test("sdk error paths fail closed (rest-x47 pass 32)", async () => {
  // Documented: mcpCall with an empty name throws SdkError("missing_tool").
  await assert.rejects(() => mcpCall({ name: "" }), (err) => {
    assert.equal(err.name, "SdkError");
    assert.equal(err.code, "missing_tool");
    return true;
  });
  // Observed: a malformed identity token is refused, never verified.
  assert.deepEqual(verifyIdentity("garbage.token.here"), {
    ok: false,
    reason: "malformed",
  });
});
