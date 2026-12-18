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

async function checkLabNavigation(origin) {
  const label = new URL(origin).hostname;
  const response = await fetch(new URL("/", origin), { signal: AbortSignal.timeout(20000), cache: "no-cache" });
  const entrance = await response.text();
  check(label + " entrance", response.ok && entrance.includes('href="/pcc-data"') && entrance.includes('href="/agentic-ops"'));
  const ops = await fetch(new URL("/agentic-ops", origin), { signal: AbortSignal.timeout(20000) });
  check(label + " Agentic Ops", ops.ok && (await ops.text()).includes('id="projects"'));
  const data = await fetch(new URL("/pcc-data", origin), { signal: AbortSignal.timeout(20000) });
  const html = await data.text();
  const nav = html.match(/<nav class="sp-nav" id="sp-nav"[^>]*>([\s\S]*?)<\/nav>/)?.[1] || "";
  const labels = [...nav.matchAll(/<a [^>]*>([^<]+)<\/a>/g)].map((match) => match[1]);
  check(label + " PCC Data Division", data.ok && html.includes("Smaller files. Every byte back."), String(data.status));
  check(label + " lab navigation", labels.slice(0, 6).join("|") === "Mosaic|Telemetry|Inference|CuNi|Agentic Ops|About", labels.join(", "));
  check(label + " guide", html.includes('id="sp-guide"'));
  check(label + " footer hashtag", html.includes(">#ImpressiveCompression</a>") && html.includes(">@slidphilabs</a>"));
}
await checkLabNavigation(base);
if (new URL(base).hostname === "spl-slidphilabs.fly.dev") {
  await checkLabNavigation("https://www.slidphilabs.com");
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

const gone = await post("/api/compress", { data_b64: Buffer.alloc(8).toString("base64") });
check("retired compress route answers 410 gone",
  gone.status === 410 && gone.json?.ok === false && gone.json.error === "gone",
  "got " + gone.status + " " + gone.text);

if (failures.length) {
  console.error(`smoke FAILED: ${failures.join(", ")}`);
  process.exit(1);
}
console.log("smoke passed");
