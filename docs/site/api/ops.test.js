/** ops handler tests (LAB50 step 47). Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE. */
import { test } from "node:test";
import assert from "node:assert/strict";
import handler from "./ops.js";

process.env.OPS_ADMIN_TOKEN = "test-ops-token-ops";
const AUTH = { authorization: "Bearer test-ops-token-ops" };

function mockRes() {
  const headers = {};
  let body = "";
  return {
    res: {
      statusCode: 200,
      setHeader(k, v) { headers[k.toLowerCase()] = String(v); },
      end(d) { if (d !== undefined) body += String(d); },
    },
    headers,
    json() { return JSON.parse(body); },
  };
}

const req = (method, query = {}, body = undefined, headers = AUTH) => ({
  method, headers: { ...headers }, query, body, url: "/api/ops",
});

test("OPTIONS answers 204", async () => {
  const { res } = mockRes();
  await handler(req("OPTIONS"), res);
  assert.equal(res.statusCode, 204);
});

test("unknown action fails closed with 400", async () => {
  const m = mockRes();
  await handler(req("GET", { action: "nope" }), m.res);
  assert.equal(m.res.statusCode, 400);
  assert.equal(m.json().error, "unknown_action");
});

test("read action on PUT is 405", async () => {
  const m = mockRes();
  await handler(req("PUT", { action: "health" }), m.res);
  assert.equal(m.res.statusCode, 405);
});

// C1 (security review Dec 12, 2026): /api/ops requires the admin token.
test("C1: no token is refused", async () => {
  const m = mockRes();
  await handler(req("GET", { action: "ledger", view: "sales" }, undefined, {}), m.res);
  assert.equal(m.res.statusCode, 401);
  assert.equal(m.json().error, "unauthorized");
});

test("C1: wrong token is refused", async () => {
  const m = mockRes();
  await handler(req("GET", { action: "ledger", view: "sales" }, undefined, { authorization: "Bearer nope" }), m.res);
  assert.equal(m.res.statusCode, 401);
});

test("C1: token in the query string is not accepted", async () => {
  const m = mockRes();
  await handler(req("GET", { action: "ledger", view: "sales", token: "test-ops-token-ops" }, undefined, {}), m.res);
  assert.equal(m.res.statusCode, 401);
});

test("C1: unset token fails closed, never open", async () => {
  const saved = process.env.OPS_ADMIN_TOKEN;
  delete process.env.OPS_ADMIN_TOKEN;
  try {
    const m = mockRes();
    await handler(req("GET", { action: "ledger", view: "sales" }), m.res);
    assert.equal(m.res.statusCode, 503);
    assert.equal(m.json().error, "admin_token_not_configured");
  } finally {
    process.env.OPS_ADMIN_TOKEN = saved;
  }
});

test("C1: valid token reaches the route and CORS is not a wildcard", async () => {
  const m = mockRes();
  await handler(req("GET", { action: "feed-types" }), m.res);
  assert.equal(m.res.statusCode, 200);
  assert.notEqual(m.headers["access-control-allow-origin"], "*");
});
