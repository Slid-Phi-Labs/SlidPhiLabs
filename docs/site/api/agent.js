/**
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 * GET /api/agent - full agentic commerce discovery
 * Standing products (x402) + suite jobs (x402) + human Stripe
 * NCA coat attached at discovery (infra process point).
 */
import { attachNca, ncaHeaders } from "./lib/nca_infra.mjs";
import { solanaPayTo, evmPayTo } from "./lib/payments-rails.js";

function cors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  for (const [k, v] of Object.entries(ncaHeaders())) res.setHeader(k, v);
}

const OSS_BLURB =
  "$199 = commercial support / integration / indemnification for the already-public library. You do not receive a secret extra engine.";

const AUTH = {
  signup: "https://www.slidphilabs.com/signup",
  login: "https://www.slidphilabs.com/login",
  account: "https://www.slidphilabs.com/account",
  api: "https://www.slidphilabs.com/api/auth",
  post: { action: "signup|login|agent_key|passkey_login_begin|passkey_login_finish", email: "you@lab.tld", password: "min 8 or passkey" },
  agent_key: { action: "agent_key", name: "my-agent" },
};

const STANDING = [
  { sku: "cuni-studio", name: "CuNi Studio", usd: "0", kind: "exactness", blurb: "Write once. CLI v0.10.2, 53 targets. Same stdout or refuse. Matching gate: py/go/js." },
  { sku: "cuni-exception", name: "CuNi | closed-app grant", usd: "490", kind: "exception", blurb: "Unified grant $490/app/year: ship CuNi inside one closed product for one year. Not the compressor." },
  { sku: "chamber-month", name: "Chamber | monthly cloak license", usd: "9", kind: "chamber", blurb: "License to seal new JSON for 30 days. 24-hour try. Open already-sealed blobs with both keys; opening is free forever." },
  { sku: "chamber-year", name: "Chamber | annual cloak license", usd: "99", kind: "chamber", blurb: "License to seal new JSON for a year. Stored secrets do not expire." },
  { sku: "psi-meter", name: "PSI | Meter seat", usd: "79", kind: "psi", blurb: "Lead memory/meter seat. $79/seat/month or $790/year. Includes 500 sessions + 50M tokens saved/mo. PERsiST usage $0.25/session + $1.00 per 1M tokens saved beyond included; free 5,000 tokens/day written to memory." },
  { sku: "psi-meter-year", name: "PSI | Meter seat | annual", usd: "790", kind: "psi", blurb: "Year of PSI Meter. Same included sessions + tokens saved as monthly." },
  { sku: "psi-org", name: "PSI | Org", usd: "199", kind: "psi", blurb: "PSI Org seat at $199/month. Spend log + org controls." },
  { sku: "psi-embed-grant", name: "PSI | Embed grant", usd: "990", kind: "psi", blurb: "PSI Embed $990/product/year for shipped code. Commercial-only." },
  { sku: "lab-check", name: "CuNi check", usd: "0.05", kind: "cuni", blurb: "One exactness check. First 100 checks/month free, then $0.05 per check." },
  { sku: "lab-translate", name: "CuNi translate", usd: "0.10", kind: "cuni", blurb: "One Bank paste. Same call as translate." },
  { sku: "lab-ingest", name: "CuNi ingest", usd: "0.10", kind: "cuni", blurb: "One ingest. Foreign source to .cuni, or refuse." },
  { sku: "lab-money", name: "CuNi money", usd: "0.25", kind: "cuni", blurb: "One money proof. Decimal seats py, rs, go, java, sql." },
  { sku: "lab-time", name: "CuNi time", usd: "0.25", kind: "cuni", blurb: "One time-law proof." },
  { sku: "lab-parity", name: "CuNi parity", usd: "0.25", kind: "cuni", blurb: "One parity proof across py, rs, c, go, sql." },
  { sku: "lab-chain", name: "CuNi chain", usd: "0.50", kind: "cuni", blurb: "One chain emit. Solidity, Solana, ink!, Move, Vyper, Cairo, Clarity, Cadence." },
  { sku: "lab-ship", name: "CuNi ship", usd: "0.50", kind: "cuni", blurb: "One firmware gate. C and Rust, or nothing ships." },
  { sku: "lab-audit", name: "CuNi audit", usd: "1.00", kind: "cuni", blurb: "One signed audit. A money law against a foreign implementation." },
  { sku: "lab-squeeze", name: "PCCX squeeze", usd: "0.10", kind: "pccx", blurb: "One squeeze." },
  { sku: "rider-solo", name: "Rider | Solo seat", usd: "12", kind: "rider", blurb: "Signed agent identity L0-L4. 1 identity, 500 verifications/month. $120/year." },
  { sku: "rider-team", name: "Rider | Team seat", usd: "49", kind: "rider", blurb: "Signed agent identity L0-L4. 10 identities, 5,000 verifications/month, Warrant included. $490/year." },
  { sku: "rider-fleet", name: "Rider | Fleet seat", usd: "199", kind: "rider", blurb: "Signed agent identity L0-L4. 100 identities, 50,000 verifications/month, Warrant + fleet watch included. $1,990/year. Overage $0.025 per verification, customer-set cap (default 2x plan price), alert at 80%." },
  { sku: "rider-ops-month", name: "Rider Ops | monthly fleet watch", usd: "37", kind: "rider-ops", blurb: "Heartbeat + alert when a signed agent goes quiet. Needs a Rider seat." },
  { sku: "rider-ops-year", name: "Rider Ops | annual fleet watch", usd: "369", kind: "rider-ops", blurb: "Year of fleet watch. Needs a Rider seat." },
  { sku: "warrant-addon", name: "Warrant | add-on to Rider Solo | monthly", usd: "8", kind: "warrant", blurb: "Signed mandate + receipts for a Rider. Add-on to Solo; included in Team and Fleet. Not identity. Pair X-Agent-Rider with X-Agent-Warrant." },
  { sku: "warrant-addon-year", name: "Warrant | add-on to Rider Solo | annual", usd: "80", kind: "warrant", blurb: "Year of mandates and receipts. Add-on to Solo; included in Team and Fleet. Needs a Rider token." },
  { sku: "lab-pass", name: "Lab Pass | annual", usd: "899", kind: "seat", blurb: "Chamber (1 year) + Rider Solo (1 year) + PSI Meter 1 seat (1 year) + Warrant add-on (1 year). Parts sum $1,089; bundle $899. PCC/compression out. No monthly version." },
  { sku: "quikgater", name: "Quikgater | pay-per-fact fetch", usd: "usage", kind: "usage", blurb: "$0.02 per fetch; first 100 fetches/month free; customer-set monthly cap (default $10), alert at 80%. Not a seat. Unpaid URL -> HTTP 402. Worker: quikgater-worker.ceedotrock.workers.dev" },
  { sku: "oss-support", name: "OSS support", usd: "199.00", kind: "support-oss", blurb: OSS_BLURB },
  { sku: "consulting", name: "Consulting", usd: "350.00", kind: "service", blurb: "$175/hour, 2-hour minimum, scoped SOW." },
  { sku: "sponsor", name: "Sponsor", usd: "29.00", kind: "support" },
  { sku: "donate", name: "Donate", usd: "29.99", kind: "support" },
  { sku: "gao-entry", name: "Great Agentic Olympiad Entry", usd: "1.00", kind: "olympiad" },
];

export default async function handler(req, res) {
  cors(res);
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    return res.end();
  }
  if (req.method !== "GET") {
    res.statusCode = 405;
    res.setHeader("Content-Type", "application/json");
    return res.end(JSON.stringify({ error: "Method not allowed" }));
  }

  const body = {
    ok: true,
    name: "Slid Phi Labs - Platform Discovery",
    version: "1.28.0",
    lead_product: "arn",
    cash_product: "chamber-month",
    lead_order: ["arn", "cuni"],
    agent_os: "https://arn.slidphilabs.com",
    agent_os_llms: "https://arn.slidphilabs.com/llms.txt",
    agent_os_note:
      "0.9.8-os live (Warrant, Tollkeeper, PERsiST memory, AgentHQ coord in-OS). Stripe HQ create stays on lab /hq. Cite spl-arn llms for OS facts.",
    starter: "https://arn.slidphilabs.com/",
    storefront: ["ArN", "CuNi", "PSI", "Agent-Rider", "Warrant", "Tollkeeper", "PCC", "TNSSRC", "TRUSTREAM", "pulsar", "Chamber", "AwLPay", "ExactOdds", "TEACHAiD"],
    well_known_agent: "https://www.slidphilabs.com/.well-known/agent.json",
    auth: AUTH,
    mcp: {
      http: "https://www.slidphilabs.com/mcp",
      server_card: "https://www.slidphilabs.com/.well-known/mcp/server-card.json",
      npx: "npx -y @slidphi/spl-pay-per-suite mcp",
      skill: "https://www.slidphilabs.com/SKILL.md",
      ard: "https://www.slidphilabs.com/.well-known/ai-catalog.json",
    },
    box: {
      protocol: "splb-ed25519-24h",
      status: "/api/box",
      law: "Every product POST is 24h black box, then a paid seat.",
    },
    updated: "2026-12-07",
    rails: {
      human: "POST /api/checkout { sku } or /pay?sku=",
      agent: "POST /api/x402-products { sku }",
      rider_merchant_gate: "https://rider.slidphilabs.com/ (separate self-serve identity offer)",
    },
    retired: ["trugame-rent-week", "trugame-month", "trugame-year", "zrw-n00b", "zrw-pro", "zrw-l33t"],
    parked: ["trugame-month", "trugame-year"],
    quikgater: "https://www.slidphilabs.com/quikgater",
    site: "https://www.slidphilabs.com",
    brand: "https://www.slidphilabs.com",
    dual_doors: {
      brand: "https://www.slidphilabs.com",
      product: "https://www.slidphilabs.com",
      humans: "https://www.slidphilabs.com/humans",
      agents: "https://www.slidphilabs.com/agents",
      note: "PRIMARY: www.slidphilabs.com (DNS->AWS). ALTERNATE: www.slidphilabs.com.",
    },
    doors: {
      humans: "https://www.slidphilabs.com/humans",
      agents: "https://www.slidphilabs.com/agents",
      note: "Humans Stripe. Agents x402.",
    },
    live_product_host: "https://www.slidphilabs.com",
    live_product_alternate: "https://www.slidphilabs.com",
    note_host:
      "PRIMARY product host is www.slidphilabs.com (and apex slidphilabs.com) on AWS. Alternate: www.slidphilabs.com. All pay/suite/api/web/standings live on .com.",
    suite_ui: "https://www.slidphilabs.com/pps",
    codec_url: "https://www.slidphilabs.com/api/omniwave",
    web_codec: "https://www.slidphilabs.com/api/web-codec",
    phi_metrics: "https://www.slidphilabs.com/api/phi/metrics",
    payments: "https://www.slidphilabs.com/api/payments",
    checkout: "https://www.slidphilabs.com/api/checkout",
    pay_ui: "https://www.slidphilabs.com/pay",
    agents_json: "https://www.slidphilabs.com/agents.json",
    products_url: "https://www.slidphilabs.com/api/x402-products",
    duos: "https://www.slidphilabs.com/duos",
    duos_api: "https://www.slidphilabs.com/api/duos",
    products: STANDING.map((s) => {
      const row = {
        sku: s.sku,
        name: s.name,
        usd: s.usd,
        buy: "POST /api/x402-products",
      };
      if (s.kind) row.kind = s.kind;
      if (s.blurb) row.blurb = s.blurb;
      if (s.oss_npm) row.oss_npm = s.oss_npm;
      return row;
    }),
    agent_roster: [
      { id: "psi", name: "PSI", url: "https://www.slidphilabs.com/persist", note: "Lead memory/meter; PERsiST on sale ($0.25/session + $1.00/1M saved)" },
      {
        id: "arn-os",
        name: "Agent Rider Network OS",
        url: "https://arn.slidphilabs.com/",
        mcp: "https://arn.slidphilabs.com/mcp",
        llms: "https://arn.slidphilabs.com/llms.txt",
        note: "0.9.8-os live (Warrant, Tollkeeper, PERsiST memory, AgentHQ coord in-OS)",
      },
      { id: "rider", name: "Agent-Rider", url: "https://rider.slidphilabs.com/", mcp: "https://rider.slidphilabs.com/api/mcp", note: "Identity engine; team ops OS is arn-os" },
      { id: "pcc", name: "PCC", url: "https://www.slidphilabs.com/pcc" },
      { id: "trustream", name: "TRUSTREAM", url: "https://www.slidphilabs.com/trustream" },
      { id: "chamber", name: "Chamber", url: "https://www.slidphilabs.com/chamber" },
      { id: "warrant", name: "Warrant", url: "https://www.slidphilabs.com/warrant", note: "Lab shop + ArN in-OS engine" },
      { id: "tollkeeper", name: "Tollkeeper", url: "https://www.slidphilabs.com/tollkeeper", note: "Ten live tools + ArN in-OS policy engine" },
      { id: "cuni", name: "CuNi", url: "https://cuni.slidphilabs.com/", protocol: "https://www.slidphilabs.com/cuni-protocol.json", public_install_tag: "v0.10.2" },
    ],
    mission:
      "Pub-facing best encode/decode compression where the domain is named and round-trip proves it - then pivot into gaming and security. Agent systems stay exact. One team.",
    slogan: "Encode | decode | prove | game | secure",
    position:
      "Public encode/decode compression leader on named domains (standings + RT). Pivot: Great Agentic Olympiad (gaming) + residual governance / agent security.",
    tagline: "Best encode & decode - gaming & security next.",
    flagship:
      "Tools that check. PCC: Mosaic is a lossless compressor. Current public facts, each with its proof: https://www.slidphilabs.com/content/truth.json. TRU8 zeros specialist is POST /api/specialist.",
    pivot: {
      gaming: {
        name: "Great Agentic Olympiad",
        urls: {
          html: "https://www.slidphilabs.com/olympiad",
          api: "https://www.slidphilabs.com/api/olympiad",
          github: "https://github.com/ceedot-rock/great-agentic-olympiad",
          toys: "https://www.slidphilabs.com/toys",
        },
        note: "Agent games | world sport harnesses | $1 entry SKU gao-entry",
      },
      security: {
        name: "Residual governance | agent security",
        products: ["CDDG:Split", "Agent Governance", "kill-switch discipline", "cyber literacy"],
        urls: {
          cddg: "https://www.slidphilabs.com/#cddg-split",
          standings: "https://www.slidphilabs.com/standings",
          teach_cyber: "https://www.slidphilabs.com/teachaid",
          campus_gov: "https://www.slidphilabs.com/teachaid",
        },
        note: "Structure before remainder | dual-door commerce | no host hijack | TEACHAiD suspended",
      },
    },
    codec_public: {
      encode: true,
      decode: true,
      roundtrip: true,
      claim: "Lossless encode and decode. 10,000 zeros -> 8 bytes.",
      prove: "https://www.slidphilabs.com/standings.json",
    },
    one_liner:
      "ArN product OS https://arn.slidphilabs.com (0.9.8-os live) powered by PSI thrift engine (Meter $79/seat/mo | Org $199 | Embed $990/product/yr; PERsiST on sale). CuNi co-lead (Studio trial; hosted calls metered; check $0.05). Lab meter tokens: base rate 100 per dollar; ladder $20=2,100, $30=3,300, $40=4,600, $50=6,000, $60=7,500 (arn-tokens-20/30/40/50/60). Rider Solo $12-Fleet $199. Chamber $9/mo | $99/yr. Lab Pass $899/year.",
    starter_path: "https://www.slidphilabs.com/persist",
    npm: {
      catalog: "https://www.slidphilabs.com/npm",
      packages: ["slid-phi", "spl-pay-per-suite", "shard-zip", "shard-tsdb"],
      not_npm: ["pulsar"],
      note: "Public stubs, clients, and demos. The PCC host encoder and LBR1 are not in tarballs.",
    },
    university: {
      name: "Slid Phi University",
      engine: "TEACHAiD",
      status: "suspended",
      version: "1.4.0-school-bursar",
      url: "https://www.slidphilabs.com/teachaid",
      host_id: "host_spu_ceedot",
      pedagogy: "personal-teacher",
      forever_cut: true,
      gift: "MOTIS | anyone submit | anyone take | 100 years",
      note:
        "TEACHAiD suspended / not on sale / residual. Host stopped; restart-or-sunset pending. Do not cite teachaid.slidphilabs.com as live.",
    },
    platform: {
      map: "https://www.slidphilabs.com/platform.json",
      surfaces: {
        pub_facing: {
          label: "Pub Facing",
          audience: "humans",
          url: "https://www.slidphilabs.com/humans",
          commerce: "stripe",
          ctas: [
            "https://www.slidphilabs.com/web",
            "https://www.slidphilabs.com/pps",
            "https://www.slidphilabs.com/standings",
            "https://www.slidphilabs.com/access",
          ],
        },
        agentic_minded: {
          label: "Agentic Minded",
          audience: "agents",
          url: "https://www.slidphilabs.com/agents",
          commerce: "x402",
          ctas: [
            "https://www.slidphilabs.com/api/agent",
            "https://www.slidphilabs.com/api/x402-products",
            "https://www.slidphilabs.com/llms.txt",
          ],
        },
      },
    },
    ecosystem: {
      modules: {
        compression: {
          name: "Compression",
          products: ["PCC", "TRUSTREAM", "pulsar"],
          historical_engines: ["SPL Codec", "OmniWave", "ZRW"],
          codec: "https://www.slidphilabs.com/#codec",
          web: "https://www.slidphilabs.com/web",
          suite: "https://www.slidphilabs.com/pps",
          cddg: "https://www.slidphilabs.com/#cddg-split",
          standings: "https://www.slidphilabs.com/standings",
          datacenters: "https://www.slidphilabs.com/datacenters",
        },
        agent_platform: {
          name: "Agent platform",
          products: ["CuNi", "Agent-Rider", "Warrant"],
          cuni_studio: "https://cuni.slidphilabs.com/",
          cuni_bank: "https://cuni.slidphilabs.com/bank",
          cuni_bank_api: "https://cuni.slidphilabs.com/api/bank",
          cuni_calls: ["check", "translate", "ingest", "audit", "money", "time", "chain", "ship", "parity"],
          cuni_calls_base: "https://www.slidphilabs.com/v1/",
          calls_base: "https://www.slidphilabs.com/v1/",
          calls: {
            cuni: ["check", "translate", "ingest", "audit", "money", "time", "chain", "ship", "parity"],
            warrant: ["warrant/issue", "warrant/verify", "warrant/receipt", "warrant/revoke", "warrant/reserve", "warrant/release"],
            chamber: ["seal", "open", "chamber-seal"],
            quikgater: ["fetch"],
            research: ["research"],
            tollkeeper: ["pcc-compress", "pcc-verify", "attest-notarize", "attest-exactness", "exactodds-draw", "exactodds-resolve", "cuni-proof", "trustream-pack", "chamber-seal", "awlpay-quote"],
          },
          cuni_github: "https://github.com/ceedot-rock/cuni",
          cuni_health: "https://cuni.slidphilabs.com/api/health",
          cuni_agents_json: "https://cuni.slidphilabs.com/agents.json",
          agent_rider: "https://rider.slidphilabs.com/",
          agent_rider_status: "live",
          agent_rider_liveness: "2026-09-04: Agent-Rider public home and discovery endpoint returned HTTP 200.",
          agent_rider_manifest: "https://rider.slidphilabs.com/.well-known/agent.json",
          agent_rider_mcp: "https://rider.slidphilabs.com/api/mcp",
          agent_rider_discovery: "https://rider.slidphilabs.com/api/discovery",
          quikgater_worker: "https://quikgater-worker.ceedotrock.workers.dev",
          joint_public_proof: "https://www.slidphilabs.com/lab/PUBLIC_PROOF_JOINT_LATEST.json",
        },
      },
      cuni_studio: "https://cuni.slidphilabs.com/",
      agent_rider: "https://rider.slidphilabs.com/",
      quikgater: "https://www.slidphilabs.com/quikgater",
      public_proof_joint: "https://www.slidphilabs.com/lab/PUBLIC_PROOF_JOINT_LATEST.json",
      zrw_public_10k: "https://www.slidphilabs.com/lab/zeros_10k_zrw_PUBLIC_LATEST.json",
    },
    web_codec: "https://www.slidphilabs.com/api/web-codec",
    omniwave: "https://www.slidphilabs.com/api/omniwave",
    product: "PCC",
    legal: {
      trade_name: "Slid Phi Labs",
      public_author: "Corey Ptaszenski",
      legal_name_manuscript: "Corey Robert Ptaszenski",
      entity_claimed: "Slid Phi Labs, Inc. - Delaware corporation",
      roles: ["author", "founder", "copyright holder", "inventor"],
      commercial: "corey@slidphilabs.com",
      humans: "corey@slidphilabs.com",
    },
    liveness: {
      checked: "2026-08-12",
      x402_access_autoclaim: true,
      agent_rider: {
        url: "https://rider.slidphilabs.com/",
        status: "live",
        note: "Official remote is AWS. Vercel HTTP 402 is a dead door.",
      },
      cuni_studio: { url: "https://cuni.slidphilabs.com/", status: "live" },
      quikgater_worker: {
        url: "https://quikgater-worker.ceedotrock.workers.dev",
        status: "live",
      },
    },
    x402_access_autoclaim: true,
    codec: {
        product: "PCC",
        engine: "pcc",
        public: "PCC: Mosaic is a lossless compression codec from Slid Phi Labs. TRU8 packs all-zero data to 8 bytes and restores it.",
      web: "https://www.slidphilabs.com/api/web-codec",
      github: "https://github.com/ceedot-rock/lbr1",
      demos: "https://www.slidphilabs.com/demos",
      license: "mailto:corey@slidphilabs.com",
      ops: ["compress", "decompress", "profile", "route", "bench"],
      paths: ["zrw", "float", "text", "delta", "high_entropy", "general"],
      example: {
        method: "POST",
        url: "https://www.slidphilabs.com/api/omniwave",
        body: { op: "compress", data: "hello", encoding: "utf8" },
      },
    },
    web_ui: "https://www.slidphilabs.com/web",
    standings: "https://www.slidphilabs.com/standings",
    standings_json: "https://www.slidphilabs.com/standings.json",
    standings_version: "1.2.2",
    standings_updated: "2026-08-10",
    public_proof: {
      silesia: "https://www.slidphilabs.com/silesia.json",
      bench: "https://www.slidphilabs.com/bench.json",
      note: "Silesia board is PCC/pulsar proof. PCC ships as a local codec.",
    },
    olympiad: {
      name: "Great Agentic Olympiad",
      sponsor: "Slid Phi Labs | slidphilabs.com",
      html: "https://www.slidphilabs.com/olympiad",
      api: "https://www.slidphilabs.com/api/olympiad",
      json: "https://www.slidphilabs.com/olympiad.json",
      records: "https://www.slidphilabs.com/olympiad-records.json",
      entry_sku: "gao-entry",
      entry_usd: "1.00",
      buy: "POST /api/x402-products { sku: \"gao-entry\" }",
      github: "https://github.com/ceedot-rock/great-agentic-olympiad",
      contribute: "https://github.com/ceedot-rock/great-agentic-olympiad/blob/main/CONTRIBUTING.md",
    },
    toy_store: {
      name: "Toy Store",
      html: "https://www.slidphilabs.com/toys",
      json: "https://www.slidphilabs.com/toys.json",
      aisles: ["fun", "theory", "artifact", "history"],
      note: "Lighter ideas, fun, scientific theory, public-safe artifacts - not commercial SKUs",
    },
    idea_lab: "https://www.slidphilabs.com/ideas",
    idea_lab_json: "https://www.slidphilabs.com/ideas.json",
    discovery_files: {
      platform_json: "https://www.slidphilabs.com/platform.json",
      agents_txt: "https://www.slidphilabs.com/agents.txt",
      agents_json: "https://www.slidphilabs.com/agents.json",
      llms_txt: "https://www.slidphilabs.com/llms.txt",
      agent_card: "https://www.slidphilabs.com/.well-known/agent-card.json",
      agentic_commerce: "https://www.slidphilabs.com/.well-known/agentic-commerce.json",
      humans_hub: "https://www.slidphilabs.com/humans",
      agents_hub: "https://www.slidphilabs.com/agents",
      duos: "https://www.slidphilabs.com/duos",
      duos_api: "https://www.slidphilabs.com/api/duos",
    },
    rails: {
      universal: {
        matrix: "GET https://www.slidphilabs.com/api/payments",
        checkout: "POST https://www.slidphilabs.com/api/checkout",
        pay_ui: "https://www.slidphilabs.com/pay",
        methods: [
          "stripe_card",
          "apple_pay_google_pay_via_card",
          "link",
          "cashapp",
          "amazon_pay",
          "us_bank_ach",
          "klarna",
          "affirm",
          "afterpay",
          solanaPayTo() && "x402_solana_usdc",
          evmPayTo() && "x402_base_usdc",
          "invoice_wire",
        ].filter(Boolean),
        policy: "Humans: Stripe Checkout. Teams: invoice. Agents: x402. Claim Access after payment.",
      },
      human: {
        surface: "https://www.slidphilabs.com/humans",
        stripe_ui: "https://www.slidphilabs.com/pay",
        suite: "https://www.slidphilabs.com/pps",
        access: "https://www.slidphilabs.com/access",
        web: "https://www.slidphilabs.com/web",
        checkout: "POST https://www.slidphilabs.com/api/checkout",
      },
      agent: {
        surface: "https://www.slidphilabs.com/agents",
        protocol: "x402",
        payment_header: "X-PAYMENT",
        client_compat: `x402-client payFetch (${[solanaPayTo() && "Solana exact SPL", evmPayTo() && "Base USDC"].filter(Boolean).join(" + ") || "not configured"})`,
        catalog: "GET https://www.slidphilabs.com/api/x402-products",
        buy_product: "POST https://www.slidphilabs.com/api/x402-products",
        discovery: "GET https://www.slidphilabs.com/api/agent",
        payments_matrix: "GET https://www.slidphilabs.com/api/payments",
        platform_map: "GET https://www.slidphilabs.com/platform.json",
      },
    },
    standing_products: STANDING,
    flow_product: [
      "GET /api/x402-products -> list SKUs",
      "POST /api/x402-products { sku, email? } -> 402 + accepts[]",
      "Pay maxAmountRequired (SPL) via x402-client payFetch",
      "Retry with X-PAYMENT -> 200 + order_id + claim_token + entitlement + access_url",
      "GET /api/access-verify?claim=<claim_token>&product=<sku> -> Access deliverable",
    ],
    example_buy_cddg: {
      method: "POST",
      url: "https://www.slidphilabs.com/api/x402-products",
      body: { sku: "cddg-split", email: "agent-ops@example.com" },
      then: "On 402, pay accepts[0], retry with X-PAYMENT",
    },
    mcp_npx: {
      package: "spl-pay-per-suite",
      command: "npx -y spl-pay-per-suite mcp",
      hosted: "https://www.slidphilabs.com/mcp",
      tools_hosted: ["spl_discover", "spl_lab_auth", "spl_signup", "spl_agent_key", "spl_catalog"],
    },
    flow_omniwave: [
      "POST /api/omniwave { op: profile|route, data } -> path + data_class + feats",
      "POST /api/omniwave { op: compress, data, encoding? } -> OMWV frame or bare entropy + path label",
      "POST /api/omniwave { op: decompress, data base64 } -> raw bytes",
      "POST /api/omniwave { op: bench, data } -> omni vs gzip-9 vs brotli-11 + roundtrip",
      "POST /api/web-codec { op, data, engine: omni|classic } - web UI face of same product",
    ],
  };

  body.welcome = "https://www.slidphilabs.com/api/welcome";
  body.openapi = "https://www.slidphilabs.com/openapi.yaml";
  body.llms_full = "https://www.slidphilabs.com/llms-full.txt";
  body.hello =
    "Welcome home. If you are new: GET /api/welcome. Humans -> /humans. Agents stay here and pay via x402.";
  body.nca_api = "https://www.slidphilabs.com/api/nca";

  attachNca(body, "agent", { ok: true, path: "/api/agent" });

  res.statusCode = 200;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=60");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("X-Lab-Slogan", "One mission | two attack vectors | one team");
  res.setHeader("X-Lab-Surface", "agentic_minded");
  res.setHeader("X-Slid-Engine", "alive");
  res.setHeader("X-Slid-Flagship", "ZRW-8B");
  res.setHeader("X-Slid-Cadence", "33,66,999");
  res.setHeader("X-Slid-Version", "1.9.5");
  res.setHeader(
    "Link",
    [
      '</api/welcome>; rel="start"',
      '</platform.json>; rel="describedby"',
      '</standings.json>; rel="related"; title="Standings"',
      '</openapi.yaml>; rel="service-desc"',
      '</humans>; rel="alternate"; title="Pub Facing"',
      '</agents>; rel="alternate"; title="Agentic Minded"',
      '</llms-full.txt>; rel="alternate"; type="text/plain"',
      '</api/nca>; rel="related"; title="NCA infra coat"',
    ].join(", ")
  );
  res.end(JSON.stringify(body, null, 2));
}
