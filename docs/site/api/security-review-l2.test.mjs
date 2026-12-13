/** L2 (security review Dec 12, 2026): Math.random used for a free-access
 * token and job/order ids. All four security-sensitive sites now use
 * crypto.randomBytes. The network-health Math.random use is deliberately
 * left: it only randomizes a temp probe filename in a server-controlled
 * directory (write/read/remove round-trip, fixed content), never a
 * token, id, or secret — see the fix log. Fake data only; no network.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import handler from "./ppp-checkout.js";

const HERE = dirname(fileURLToPath(import.meta.url));

function fakeRes() {
  const res = { statusCode: 0, headers: {}, body: null, setHeader(k, v) { this.headers[k] = v; }, end(s) { this.body = s; } };
  return res;
}

async function freeToken() {
  const req = { method: "POST", headers: { host: "www.slidphilabs.com" }, body: { bytes: 100 } };
  const res = fakeRes();
  await handler(req, res);
  assert.equal(res.statusCode, 200);
  return JSON.parse(res.body);
}

test("L2 free-access token is 128-bit CSPRNG hex, unique per call", async () => {
  const a = await freeToken();
  const b = await freeToken();
  assert.equal(a.free, true);
  assert.match(a.token, /^free_[0-9a-f]{32}$/);
  assert.match(b.token, /^free_[0-9a-f]{32}$/);
  assert.notEqual(a.token, b.token);
  assert.ok(a.access_url.includes(encodeURIComponent(a.token)));
});

test("L2 no Math.random remains in the token/id sites; each uses randomBytes", () => {
  for (const f of ["ppp-checkout.js", "x402-products.js", "x402-suite.js", "ppp-job.js"]) {
    const src = readFileSync(join(HERE, f), "utf8");
    assert.ok(!src.includes("Math.random"), `${f} must not use Math.random`);
    assert.ok(src.includes("randomBytes"), `${f} must use randomBytes`);
  }
});
