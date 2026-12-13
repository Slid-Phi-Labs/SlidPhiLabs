/** L5 (security review Dec 12, 2026): the game pass cookie was an unsigned
 * `kind.<timestamp>` value anyone could forge, and cookies lacked the
 * Secure flag. Cookies are now HMAC-signed under SPL_GAME_PASS_SECRET
 * (fail closed when unset) and set with Secure + HttpOnly + SameSite=Lax.
 * Fake Stripe fetch only; no network.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";

const SECRET = "l5-fake-game-pass-secret";
const realFetch = globalThis.fetch;

function mockRes() {
  let body = "";
  const headers = {};
  return {
    res: {
      statusCode: 200, headers,
      setHeader(k, v) { headers[String(k).toLowerCase()] = String(v); },
      getHeader(k) { return headers[String(k).toLowerCase()]; },
      end(d) { if (d !== undefined) body += String(d); },
    },
    headers, text: () => body, json: () => JSON.parse(body),
  };
}

function stubStripe(sku) {
  globalThis.fetch = async () => ({
    json: async () => ({ payment_status: "paid", status: "complete", metadata: { sku } }),
  });
}

async function activate(sku) {
  const { default: handler } = await import("./rent-game.js");
  const m = mockRes();
  await handler({ method: "POST", headers: { host: "www.slidphilabs.com" }, body: { action: "activate", session: "cs_test_l5", sku } }, m.res);
  return m;
}

async function getWithCookie(cookieHeader) {
  const { default: handler } = await import("./rent-game.js");
  const m = mockRes();
  await handler({ method: "GET", headers: { host: "www.slidphilabs.com", cookie: cookieHeader } }, m.res);
  return m.json();
}

test("L5 activation issues a signed Secure/HttpOnly pass cookie that opens the pass door", async () => {
  process.env.SPL_GAME_PASS_SECRET = SECRET;
  process.env.STRIPE_SECRET_KEY = "sk_test_l5fake";
  stubStripe("trugame-month");
  try {
    const m = await activate("trugame-month");
    assert.equal(m.res.statusCode, 200);
    const setCookie = m.headers["set-cookie"];
    assert.match(setCookie, /^spl_game=month\.\d+\.[0-9a-f]{64}; Path=\/; Max-Age=2592000; HttpOnly; Secure; SameSite=Lax$/);
    const cookie = setCookie.split(";")[0];
    const door = await getWithCookie(cookie);
    assert.equal(door.door, "pass");
    assert.equal(door.kind, "month");
  } finally { globalThis.fetch = realFetch; delete process.env.STRIPE_SECRET_KEY; }
});

test("L5 activation issues a signed rent cookie that opens the rent door", async () => {
  process.env.SPL_GAME_PASS_SECRET = SECRET;
  process.env.STRIPE_SECRET_KEY = "sk_test_l5fake";
  stubStripe("trugame-rent-week");
  try {
    const m = await activate("trugame-rent-week");
    assert.equal(m.res.statusCode, 200);
    const setCookie = m.headers["set-cookie"];
    assert.match(setCookie, /^spl_rent=rent\.\d+\.[0-9a-f]{64}; Path=\/; Max-Age=604800; HttpOnly; Secure; SameSite=Lax$/);
    const door = await getWithCookie(setCookie.split(";")[0]);
    assert.equal(door.door, "rent");
  } finally { globalThis.fetch = realFetch; delete process.env.STRIPE_SECRET_KEY; }
});

test("L5 forged, legacy-unsigned, and tampered cookies open nothing", async () => {
  process.env.SPL_GAME_PASS_SECRET = SECRET;
  const now = Date.now();
  // Legacy unsigned format (the pre-fix shape).
  assert.equal((await getWithCookie(`spl_game=year.${now}`)).door, "none");
  assert.equal((await getWithCookie(`spl_rent=1.${now}`)).door, "none");
  // Forged signature (signed with the wrong secret).
  const forged = `year.${now}.${createHmac("sha256", "wrong-secret").update(`year.${now}`).digest("hex")}`;
  assert.equal((await getWithCookie(`spl_game=${forged}`)).door, "none");
  // Valid signature, tampered timestamp.
  const good = `year.${now}.${createHmac("sha256", SECRET).update(`year.${now}`).digest("hex")}`;
  assert.equal((await getWithCookie(`spl_game=${good}`)).door, "pass");
  const tampered = `year.${now + 1000}.${good.split(".")[2]}`;
  assert.equal((await getWithCookie(`spl_game=${tampered}`)).door, "none");
  // Expired pass (signed, 400 days old).
  const old = Date.now() - 400 * 864e5;
  const expired = `year.${old}.${createHmac("sha256", SECRET).update(`year.${old}`).digest("hex")}`;
  assert.equal((await getWithCookie(`spl_game=${expired}`)).door, "none");
});

test("L5 no secret: activation fails closed and no cookie is trusted", async () => {
  delete process.env.SPL_GAME_PASS_SECRET;
  process.env.STRIPE_SECRET_KEY = "sk_test_l5fake";
  stubStripe("trugame-month");
  try {
    const m = await activate("trugame-month");
    assert.equal(m.res.statusCode, 503);
    assert.equal(m.json().error, "game_pass_secret_not_configured");
    assert.equal(m.headers["set-cookie"], undefined);
    const now = Date.now();
    const signed = `year.${now}.${createHmac("sha256", SECRET).update(`year.${now}`).digest("hex")}`;
    assert.equal((await getWithCookie(`spl_game=${signed}`)).door, "none");
  } finally { globalThis.fetch = realFetch; delete process.env.STRIPE_SECRET_KEY; }
});
