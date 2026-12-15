#!/usr/bin/env node
/**
 * SPL Pay Per Suite CLI
 *   spl-pps x402       agent discovery
 *   spl-pps catalog    standing products (x402)
 *   spl-pps buy --sku chamber-year [--email] [--payment HDR | --dev-bypass]
 *   spl-pps mcp        run the MCP server
 */
import {
  agentDiscovery,
  x402Catalog,
  x402BuyProduct,
  X402_PRODUCTS_URL,
  SERVICE_NAME,
  SITE_PPS,
  STRIPE_PAYMENT_LINK,
} from "./index.mjs";

function usage() {
  console.log(`
${SERVICE_NAME} - humans: Stripe | agents: x402

Usage:
  spl-pps x402                 # agent discovery
  spl-pps catalog              # standing products (x402)
  spl-pps buy --sku chamber-year [--email] [--payment HDR | --dev-bypass]
  spl-pps open
  spl-pps mcp

Site:          ${SITE_PPS}
Stripe:        ${STRIPE_PAYMENT_LINK}
x402 products: ${X402_PRODUCTS_URL}
Agent pay:     x402-client payFetch against the product URL
`);
}

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--email" || a === "-e") args.email = argv[++i];
    else if (a === "--note") args.note = argv[++i];
    else if (a === "--payment") args.payment = argv[++i];
    else if (a === "--sku") args.sku = argv[++i];
    else if (a === "--dev-bypass") args.devBypass = true;
    else if (a === "--help" || a === "-h") args.help = true;
    else if (a.startsWith("-")) {
      console.error("Unknown flag:", a);
      process.exit(2);
    } else args._.push(a);
  }
  return args;
}

async function main() {
  const argv = process.argv.slice(2);
  const cmd = argv[0] || "help";
  const args = parseArgs(argv.slice(1));

  if (cmd === "help" || args.help) {
    usage();
    return;
  }

  if (cmd === "open") {
    console.log(SITE_PPS);
    return;
  }

  if (cmd === "mcp" || cmd === "mcp-serve") {
    await import("./mcp-server.mjs");
    return;
  }

  if (cmd === "x402" || cmd === "agent") {
    console.log(JSON.stringify(await agentDiscovery(), null, 2));
    return;
  }

  if (cmd === "catalog" || cmd === "x402-catalog") {
    console.log(JSON.stringify(await x402Catalog(), null, 2));
    return;
  }

  if (cmd === "buy" || cmd === "x402-buy") {
    const sku = args.sku || args._[0];
    if (!sku) {
      console.error("--sku required (e.g. chamber-year, gc-year, lab-pass)");
      process.exit(1);
    }
    const opts = {
      sku,
      email: args.email || "",
      note: args.note || "",
      paymentHeader: args.payment,
      devBypass: !!args.devBypass,
    };
    try {
      console.log(JSON.stringify(await x402BuyProduct(opts), null, 2));
    } catch (e) {
      if (e.status === 402) {
        console.error("# Payment required - pay accepts[0] then: spl-pps buy --sku " + sku + " --payment <HDR>");
        console.log(JSON.stringify(e.requirements, null, 2));
        process.exit(402 % 256);
      }
      throw e;
    }
    return;
  }

  console.error("Unknown command: " + cmd);
  usage();
  process.exit(2);
}

main().catch((e) => {
  console.error(e.message || e);
  process.exit(1);
});
