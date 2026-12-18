/** The public site is built from content/truth.json and proven against it. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { loadTruth, buildAll, BUILD_MARK } from "../../scripts/build-site.mjs";
import { checkTruth, pageText } from "../../scripts/check-truth.mjs";
import { renderLabPage } from "../../lib/lab-header.mjs";

const site = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const clone = (x) => JSON.parse(JSON.stringify(x));

test("built pages are current and pass the truth check", () => {
  assert.deepEqual(checkTruth(), []);
});

test("a hard-coded figure on a page fails the check", () => {
  const t = loadTruth();
  const files = buildAll(t);
  files["telemetry.html"] = files["telemetry.html"].replace("</main>", "<p>Logs shrink 37 times.</p></main>");
  const problems = checkTruth({ truth: t, files });
  assert.ok(problems.some((p) => p.includes("figure 37")), problems.join("\n"));
  assert.ok(problems.some((p) => p.includes("text not in truth.json")), problems.join("\n"));
});

test("a raw number in copy fails the check", () => {
  const t = clone(loadTruth());
  t.pages.find((p) => p.id === "home").sections[0].lede = "Saves 40 percent on logs.";
  assert.ok(checkTruth({ truth: t, files: buildAll(t) }).some((p) => p.includes("copy has a raw number")));
});

test("a fact without proof fails the check", () => {
  const t = clone(loadTruth());
  t.facts["chamber.month"].proof = [];
  assert.ok(checkTruth({ truth: t, files: buildAll(t) }).some((p) => p.includes("chamber.month: has no proof")));
});

test("a wrong price in truth fails against pricing.json", () => {
  const t = clone(loadTruth());
  t.facts["chamber.month"].proof[0].equals = 25;
  assert.ok(checkTruth({ truth: t, files: buildAll(t) }).some((p) => p.includes("/products/chamber/plans/month/usd")));
});

test("banned figures fail the check wherever they appear", () => {
  const t = clone(loadTruth());
  for (const banned of ["51,498,645", "55,745,438", "18,956,663", "5.3:1", "40% smaller"]) {
    const files = buildAll(t);
    files["about.html"] = files["about.html"].replace("</main>", "<p>" + banned + "</p></main>");
    assert.ok(checkTruth({ truth: t, files }).some((p) => p.includes("/about: banned")), banned);
    const llms = buildAll(t);
    llms["llms.txt"] += banned + "\n";
    assert.ok(checkTruth({ truth: t, files: llms }).some((p) => p.startsWith("llms.txt: banned")), banned);
  }
});

test("payment wording needs the locked line, word for word", () => {
  const t = loadTruth();
  const line = t.facts["payments.locked_line"].value;
  assert.equal(line, "402 OK; live settle via XPay in flight");
  for (const f of ["pricing.html", "terms.html", "refund-policy.html", "privacy.html"]) {
    assert.ok(pageText(readFileSync(join(site, f), "utf8")).all.join("\n").includes(line), f);
  }
  const files = buildAll(t);
  files["pricing.html"] = files["pricing.html"].split(line).join("402 OK; live settlement in flight");
  assert.ok(checkTruth({ truth: t, files }).some((p) => p.includes("/pricing: payment wording without the locked line")));
});

test("pricing leads with the free Mosaic try, then CuNi, and never Rider", () => {
  const html = readFileSync(join(site, "pricing.html"), "utf8");
  const first = html.indexOf("sp-price-featured");
  assert.ok(first > 0);
  assert.ok(html.indexOf("PCC: Mosaic", first) < html.indexOf("CuNi", first));
  assert.ok(html.indexOf('href="/box"', first) > first);
  assert.doesNotMatch(pageText(html).all.join(" "), /\bRider\b/);
});

test("the guide is open: no sign-in, no Rider, no account wording", () => {
  for (const f of ["explore/slid-llm/index.html", "index.html"]) {
    const text = pageText(readFileSync(join(site, f), "utf8")).all.join(" ");
    assert.doesNotMatch(text, /Rider|account|log in|sign in with/i, f);
  }
  const html = readFileSync(join(site, "explore/slid-llm/index.html"), "utf8");
  assert.match(html, /src="https:\/\/spl-slid-llm-well\.fly\.dev\/"/);
});

test("enwik8 numbers stay off until a public receipt exists", () => {
  for (const f of Object.keys(buildAll())) {
    const body = readFileSync(join(site, f), "utf8");
    assert.doesNotMatch(body, /enwik8|18,?956,?663/i, f);
  }
});

test("retired pages redirect to the closest new page", () => {
  const r = JSON.parse(readFileSync(join(site, "lib", "site-redirects.json"), "utf8"));
  assert.equal(r["/pcc"], "/pcc/mosaic");
  assert.equal(r["/rider"], "/store");
  assert.equal(r["/projects"], "/store");
  assert.equal(r["/projects.html"], "/store");
  assert.equal(r["/chamber"], "/cuni#chamber");
  assert.equal(r["/trustream"], "/telemetry");
  assert.equal(r["/contact"], "/about#contact");
  for (const [src] of Object.entries(r)) {
    const f = src.replace(/^\//, "");
    if (f.endsWith(".html")) assert.ok(!existsSync(join(site, f)) || loadTruth().kept.files.includes(f), src);
  }
  const server = readFileSync(join(site, "server.mjs"), "utf8");
  assert.match(server, /SITE_REDIRECTS\[p0\] \|\| gone\[p0\]/);
});

test("built pages are served as-is; kept pages get the shared header", () => {
  const built = readFileSync(join(site, "index.html"), "utf8");
  assert.ok(built.includes(BUILD_MARK));
  assert.equal(renderLabPage(built), built);
  const kept = renderLabPage(readFileSync(join(site, "pay.html"), "utf8"));
  assert.match(kept, /<header class="sp-header" id="sp-header">/);
  assert.match(kept, /id="sp-guide"/);
  assert.match(kept, /\/assets\/sp-site\.css/);
  assert.doesNotMatch(kept, /Use your Agent Rider Network account/);
});

test("the guide dialog script loads only the guide URL from truth.json", () => {
  const js = readFileSync(join(site, "assets", "sp-site.js"), "utf8");
  const m = js.match(/const GUIDE_URL = "([^"]+)"/);
  assert.ok(m, "GUIDE_URL constant");
  assert.equal(m[1], loadTruth().facts["guide.url"].value);
});

test("the TNSSRC figure stays in truth.json unchanged, unpublished, and off every built file", () => {
  const t = loadTruth();
  assert.equal(t.facts["tnssrc.bytes"].value, "43,724,575");
  assert.equal(t.facts["tnssrc.bytes"].published, false);
  assert.match(t.facts["tnssrc.bytes"].status, /withdrawn/);
  for (const rel of Object.keys(buildAll(t))) {
    const body = readFileSync(join(site, rel), "utf8");
    assert.ok(!/43[,.]?724[,.]?575/.test(body), rel + " shows the unpublished TNSSRC figure");
  }
  const copy = clone(t);
  copy.pages.find((p) => p.id === "about").sections[0].lede = "{{tnssrc.bytes}}";
  assert.throws(() => buildAll(copy), /not published/);
});

test("withdrawn Silesia figures stay off other public files unless a data entry marks them withdrawn", async () => {
  const { checkPublicFiles } = await import("../../scripts/check-truth.mjs");
  assert.deepEqual(checkPublicFiles(), []);
  assert.ok(checkPublicFiles(loadTruth(), { "press.txt": "PCC packs Silesia to 51,498,645 bytes." }).some((p) => p.startsWith("press.txt")));
  assert.ok(checkPublicFiles(loadTruth(), { "agents.json": JSON.stringify({ note: "TNSSRC 43,724,575" }) }).some((p) => p.includes("unpublished")));
  const unmarked = JSON.stringify({ totals: { pcc: { packed_bytes: 51498645 } } });
  assert.ok(checkPublicFiles(loadTruth(), { "silesia.json": unmarked }).some((p) => p.includes("not marked withdrawn")));
  const marked = JSON.stringify({ status: "withdrawn 2026-11-26", totals: { pcc: { packed_bytes: 51498645 } } });
  assert.deepEqual(checkPublicFiles(loadTruth(), { "silesia.json": marked }), []);
});

test("agent discovery and MCP catalogs keep their shape and quote no withdrawn figure", async () => {
  const agent = readFileSync(join(site, "api", "agent.js"), "utf8");
  const catalogs = readFileSync(join(site, "api", "lib", "mcp-catalogs.mjs"), "utf8");
  const mcp = readFileSync(join(site, "api", "mcp.js"), "utf8");
  for (const [name, body] of [["agent.js", agent], ["mcp-catalogs.mjs", catalogs], ["mcp.js", mcp]]) {
    assert.doesNotMatch(body, /51[,.]?498[,.]?645|55[,.]?745[,.]?438|50[,.]?541[,.]?135|Official Silesia|Board stamp/, name);
  }
  assert.match(agent, /flagship:/);
  const { CATALOGS } = await import("./mcp-catalogs.mjs");
  const ids = CATALOGS.map((c) => c.id);
  for (const id of ["pcc", "pulsar", "measure"]) assert.ok(ids.includes(id), id);
  const pulsar = CATALOGS.find((c) => c.id === "pulsar").entries.map((e) => e.id);
  assert.deepEqual(pulsar, ["cousin", "exception", "silesia"]);
});

test("Chamber is $9 a month or $99 a year, in pricing.json, the facts and the built pages", () => {
  const t = loadTruth();
  const pricing = JSON.parse(readFileSync(join(site, "pricing.json"), "utf8"));
  assert.equal(pricing.products.chamber.plans.month.usd, 9);
  assert.equal(pricing.products.chamber.plans.year.usd, 99);
  assert.equal(pricing.math.lab_pass_parts_sum, 99 + 12 * 10 + 790 + 80);
  assert.equal(t.facts["chamber.month"].value, "$9 a month");
  assert.equal(t.facts["chamber.year"].value, "$99 a year");
  const types = t.facts["chamber.month"].proof.map((p) => p.type);
  assert.ok(types.includes("repo-json") && types.includes("url") && types.includes("owner"), types.join());
  const files = buildAll(t);
  assert.match(files["pricing.html"], /\$9 a month/);
  assert.match(files["pricing.html"], /\$99 a year/);
  assert.match(files["pricing.html"], /"price":\s*"9(\.00)?"|"price":\s*9\b/);
  for (const [name, body] of Object.entries(files)) assert.doesNotMatch(body, /\$20 a month|\$200 a year/, name);
});

test("an owner proof needs who, when and what was said", () => {
  const t = clone(loadTruth());
  delete t.facts["try.opens"].proof[0].on;
  assert.ok(checkTruth({ truth: t, files: buildAll(t) }).some((p) => p.includes("try.opens") && p.includes("owner proof needs")));
});

test("the free try opens Chamber everywhere it is described", () => {
  const t = loadTruth();
  assert.equal(t.facts["try.opens"].value, "Chamber");
  const files = buildAll(t);
  for (const f of ["agentic-ops.html", "pcc-data.html", "pricing.html", "pcc/mosaic/index.html", "box.html"]) {
    const text = pageText(files[f]).all.join(" ");
    assert.match(text, /opens Chamber|Chamber free|Try Chamber/, f);
  }
  assert.match(pageText(files["pcc/mosaic/index.html"]).all.join(" "), /Want to try it on your data\? Email corey@slidphilabs\.com/);
});

test("no page offers a Stripe checkout for Chamber, which has no live price", () => {
  const t = loadTruth();
  const files = buildAll(t);
  for (const [name, body] of Object.entries(files)) assert.doesNotMatch(body, /\/pay\?sku=chamber/, name);
  for (const f of t.kept.files) {
    const body = readFileSync(join(site, f), "utf8");
    assert.doesNotMatch(body, /\/pay\?sku=chamber/, f);
  }
});

test("the Store page says the programs are for sale and gives no price", () => {
  const t = loadTruth();
  const files = buildAll(t);
  const page = t.pages.find((p) => p.id === "store");
  const text = pageText(files[page.file]).all.join(" ");
  assert.match(text, /for sale/);
  assert.match(text, /corey@slidphilabs\.com/);
  assert.doesNotMatch(text, /\$\s?\d/);
  assert.match(text, /Need something that doesn't exist yet\? Tell us what you need and we'll build it\./);
});

test("every built page footer carries #ImpressiveCompression and @slidphilabs linked to X", () => {
  const t = loadTruth();
  const files = buildAll(t);
  for (const p of t.pages) {
    const html = files[p.file];
    const foot = html.slice(html.indexOf('<footer class="sp-footer"'));
    assert.match(foot, /<a href="https:\/\/x\.com\/slidphilabs" rel="noopener">#ImpressiveCompression<\/a>/, p.path);
    assert.match(foot, /<a href="https:\/\/x\.com\/slidphilabs" rel="noopener">@slidphilabs<\/a>/, p.path);
  }
});

test("the menu is Mosaic, Telemetry, Inference, CuNi, Store, Pricing, About", () => {
  const t = loadTruth();
  assert.deepEqual(t.ui.nav.map((n) => n.label.replace("{{cuni.name}}", "CuNi")), ["Mosaic", "Telemetry", "Inference", "CuNi", "Store", "Pricing", "About"]);
});
