/** Post-deploy smoke gate. Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 *
 * Usage: node docs/site/scripts/smoke.mjs <base-url>
 * Probes readiness, discovery, the public checkout catalog, and the
 * unauthenticated compression response without submitting a payment.
 */
const base = (process.argv[2] || "").replace(/\/+$/, "");
if (!base) {
  console.error("usage: node smoke.mjs <base-url>");
  process.exit(2);
}

async function get(path) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 20000);
  try {
    const r = await fetch(base + path, { signal: ctrl.signal });
    const text = await r.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* non-JSON is itself a failure below */ }
    return { status: r.status, json, text: text.slice(0, 200) };
  } catch (e) {
    return { status: 0, json: null, text: String((e && e.message) || e) };
  } finally {
    clearTimeout(t);
  }
}

async function post(path, body) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 30000);
  try {
    const r = await fetch(base + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    const text = await r.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* handled below */ }
    return { status: r.status, json, text: text.slice(0, 200) };
  } catch (e) {
    return { status: 0, json: null, text: String((e && e.message) || e) };
  } finally {
    clearTimeout(t);
  }
}

const failures = [];
function check(name, cond, detail = "") {
  if (cond) console.log(`ok: ${name}`);
  else {
    console.error(`FAIL: ${name} ${detail}`);
    failures.push(name);
  }
}

const health = await get("/api/health");
check("health 200", health.status === 200, `got ${health.status}`);
check("health ready", health.json?.ok === true, health.text);

const agent = await get("/api/agent");
check("agent discovery 200", agent.status === 200, `got ${agent.status}`);
check("agent discovery contract",
  agent.json?.ok === true && typeof agent.json.lead_product === "string" &&
  typeof agent.json.agent_os === "string" && agent.json.agent_os.startsWith("https://"),
  agent.text);

const [catalog, pricing] = await Promise.all([
  get("/api/x402-products"),
  get("/pricing.json"),
]);
check("catalog 200", catalog.status === 200, `got ${catalog.status}`);
check("public pricing 200", pricing.status === 200, `got ${pricing.status}`);
const products = Array.isArray(catalog.json?.products) ? catalog.json.products : [];
for (const [sku, priceField] of [
  ["psi-meter", "psi_meter_seat"],
  ["psi-meter-year", "psi_meter_year"],
  ["psi-org", "psi_org"],
]) {
  const dollars = pricing.json?.math?.[priceField];
  const catalogCents = products.find((product) => product.sku === sku)?.amount_cents;
  check(`price parity: ${sku}`, Number.isFinite(dollars) && dollars > 0 &&
    catalogCents === Math.round(dollars * 100),
  `public USD ${dollars}, catalog cents ${catalogCents}`);
}

const paid = await post("/api/compress", { data_b64: Buffer.alloc(8).toString("base64") });
check("compression response",
  (paid.status === 200 && paid.json?.ok === true) ||
  (paid.status === 402 && paid.json?.ok === false && paid.json.error === "tool_called_only"),
  `got ${paid.status} ${paid.text}`);

if (failures.length) {
  console.error(`smoke FAILED: ${failures.join(", ")}`);
  process.exit(1);
}
console.log("smoke passed");
