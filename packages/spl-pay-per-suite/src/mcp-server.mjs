#!/usr/bin/env node
/**
 * SPL Pay Per Suite - MCP server (stdio JSON-RPC / tools-list style)
 *
 * Tools:
 *   cuni_bank and the CuNi tools
 *   spl_lab_auth
 *   spl_pps_info
 *   spl_pps_x402_info
 *   spl_pps_x402_catalog
 *   spl_pps_x402_buy
 *
 * Env:
 *   SPL_PPS_API, SPL_PPS_SITE, SPL_PPS_PAYMENT_LINK, X402_DEV_BYPASS
 */
import readline from "node:readline";
import { dispatchCuni, CUNI_TOOLS } from "./cuni-calls.mjs";
import {
  CALL_TOOLS,
  aliasTool,
  TOLL_TOOLS,
  dispatchToll,
  dispatchFetch,
  dispatchSqueeze,
  dispatchPublic,
} from "./call-doors.mjs";
import {
  agentDiscovery,
  x402Catalog,
  x402BuyProduct,
  X402_PRODUCTS_URL,
  SERVICE_NAME,
  SITE_PPS,
  STRIPE_PAYMENT_LINK,
} from "./index.mjs";

const SUITE_LINE =
  "Slid Phi Labs: CuNi, Agent^Rider, Quikgater, and licenses. PCC ships as a local codec.";

const TOOLS = [
  {
    name: "cuni_bank",
    description:
      "CuNi Bank: paste N, get X. Ingest -> emit -> prove, or refuse. v1 from Python. Args: source, from (py|cuni), to (js|go|py|ts).",
    inputSchema: {
      type: "object",
      properties: {
        source: { type: "string" },
        from: { type: "string" },
        to: { type: "string" },
      },
      required: ["source", "to"],
    },
  },
  ...CUNI_TOOLS,
  ...CALL_TOOLS,
  {
    name: "spl_lab_auth",
    description:
      "One lab account for every Slid Phi product. POST https://www.slidphilabs.com/api/auth {action:signup|login,email,password,name}. Then open CuNi, Rider, Chamber with the token. Humans: /signup /login /account.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "spl_pps_info",
    description:
      "SPL Pay Per Suite overview: " +
      SUITE_LINE +
      " Stripe (humans) + x402 (agents). Seats: Chamber $20/$200 | Rider Solo $12 Team $49 Fleet $199 | Lab Pass $899 | consulting $350.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "spl_pps_x402_info",
    description:
      "Agentic commerce discovery: standing product catalog, headers, flow. Stripe remains for humans.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "spl_pps_x402_catalog",
    description:
      "List standing Slid Phi Labs seats agents can buy via x402 (Chamber, Rider, Lab Pass, consulting).",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "spl_pps_x402_buy",
    description:
      "Buy a standing license product via x402. Without paymentHeader -> returns 402 requirements. With paymentHeader (or devBypass) -> order_id + access_url.",
    inputSchema: {
      type: "object",
      properties: {
        sku: {
          type: "string",
          description:
            "any catalog SKU: Rider Solo $12 Team $49 Fleet $199, Lab Pass $899, TNSSRC grant $369, unified grant $490, consulting $350 (see spl_pps_x402_catalog)",
        },
        email: { type: "string" },
        note: { type: "string" },
        paymentHeader: { type: "string" },
        devBypass: { type: "boolean" },
      },
      required: ["sku"],
    },
  },
];

function ok(id, result) {
  return { jsonrpc: "2.0", id, result };
}
function err(id, code, message) {
  return { jsonrpc: "2.0", id, error: { code, message } };
}

async function callTool(name, args = {}) {
  if (name === "squeeze" || name === "pccx_encode") return dispatchSqueeze(args);
  if (TOLL_TOOLS.includes(name)) return dispatchToll(name, args);
  if (name === "fetch") return dispatchFetch(args);
  if (name === "seal" || name === "open" || name === "research" || name === "spl_research" || name.startsWith("warrant_")) {
    return dispatchPublic(name === "spl_research" ? "research" : name, args);
  }
  const routed = aliasTool(name) || name;
  switch (routed) {
    case "cuni_bank":
    case "check":
    case "translate":
    case "ingest":
    case "audit":
    case "money":
    case "time":
    case "chain":
    case "ship":
    case "parity":
      return dispatchCuni(name, args);
    case "spl_lab_auth":
      return {
        signup: "https://www.slidphilabs.com/signup",
        login: "https://www.slidphilabs.com/login",
        account: "https://www.slidphilabs.com/account",
        api: "POST https://www.slidphilabs.com/api/auth",
        body: { action: "signup|login", email: "", password: "", name: "" },
        lead_product: "cuni",
        cash_product: "gc-year",
      };
    case "spl_pps_info":
      return {
        service: SERVICE_NAME,
        site: SITE_PPS,
        standing_skus_usd: {
          "chamber-month": 20,
          "chamber-year": 200,
          "rider-solo": 12,
          "rider-team": 49,
          "rider-fleet": 199,
          "rider-solo-year": 120,
          "rider-team-year": 490,
          "rider-fleet-year": 1990,
          "rider-ops-month": 37,
          "rider-ops-year": 369,
          "lab-pass": 899,
          "trugame-month": 0, // parked - not sold
          "trugame-year": 0, // parked - not sold
          consulting: 350,
          "oss-support": 199,
        },
        catalog: X402_PRODUCTS_URL,
        pay_human: STRIPE_PAYMENT_LINK,
        pay_agent_products: X402_PRODUCTS_URL,
        rails: { human: "stripe", agent: "x402" },
        npm: "spl-pay-per-suite",
        cli: "npx spl-pay-per-suite x402|catalog|buy|mcp",
        discovery: "https://www.slidphilabs.com/api/agent",
        pay_ui: "https://www.slidphilabs.com/pay",
        canonical_doc: "docs/NPM_PRICING.md",
        one_liner: SUITE_LINE,
      };
    case "spl_pps_x402_info":
      return agentDiscovery();
    case "spl_pps_x402_catalog":
      return x402Catalog();
    case "spl_pps_x402_buy": {
      try {
        return await x402BuyProduct(args);
      } catch (e) {
        if (e.status === 402) {
          return {
            payment_required: true,
            status: 402,
            sku: args.sku,
            requirements: e.requirements,
            how: "Pay accepts[0] then call again with paymentHeader",
          };
        }
        throw e;
      }
    }
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

async function handle(msg) {
  const { id, method, params } = msg;
  if (method === "initialize") {
    return ok(id, {
      protocolVersion: "2024-11-05",
      serverInfo: { name: "spl-pay-per-suite", version: "1.0.0" },
      capabilities: { tools: {} },
    });
  }
  if (method === "notifications/initialized" || method === "initialized") {
    return null;
  }
  if (method === "tools/list" || method === "list_tools") {
    return ok(id, { tools: TOOLS });
  }
  if (method === "tools/call" || method === "call_tool") {
    const name = params?.name || params?.tool;
    const args = params?.arguments || params?.args || {};
    try {
      const result = await callTool(name, args);
      return ok(id, {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: result,
      });
    } catch (e) {
      return err(id, -32000, e.message || String(e));
    }
  }
  if (method === "ping") return ok(id, {});
  return err(id, -32601, `Method not found: ${method}`);
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", async (line) => {
  const t = line.trim();
  if (!t) return;
  let msg;
  try {
    msg = JSON.parse(t);
  } catch {
    process.stdout.write(JSON.stringify(err(null, -32700, "Parse error")) + "\n");
    return;
  }
  const out = await handle(msg);
  if (out) process.stdout.write(JSON.stringify(out) + "\n");
});

process.stderr.write(`${SERVICE_NAME} MCP ready (stdio)\n`);
