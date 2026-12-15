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

const HERE = dirname(fileURLToPath(import.meta.url));

test("L2 no Math.random remains in the token/id sites; each uses randomBytes", () => {
  for (const f of ["x402-products.js"]) {
    const src = readFileSync(join(HERE, f), "utf8");
    assert.ok(!src.includes("Math.random"), `${f} must not use Math.random`);
    assert.ok(src.includes("randomBytes"), `${f} must use randomBytes`);
  }
});
