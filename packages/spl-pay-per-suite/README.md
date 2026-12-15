# spl-pay-per-suite

Standing-license catalog, x402 purchase, CuNi and Agent^Rider tools, and an MCP server for Slid Phi Labs. Dual-licensed: AGPL-3.0-or-later or a paid grant.

PCC ships as a local codec. This package does not compress data and calls no compression service.

Canonical catalog: [GET /api/x402-products](https://www.slidphilabs.com/api/x402-products)

## Install

```bash
npm i @slidphi/spl-pay-per-suite
npx spl-pay-per-suite catalog
npx -y @slidphi/spl-pay-per-suite mcp
```

```js
import { x402Catalog, agentDiscovery } from "spl-pay-per-suite";

const catalog = await x402Catalog();
```

MCP tools include `cuni_bank`, `spl_pps_info`, `spl_pps_x402_catalog`, `spl_pps_x402_buy`. Tool catalog: `https://www.slidphilabs.com/mcp`.

## Agents: licenses

Two legal ways to use this. Pick one.

1. **Free - AGPL-3.0-or-later.** Install and use. No key, no payment. Copyleft applies if you ship it.
2. **Paid grant.** A paid commercial grant covers commercial use of this surface (see LICENSE.COMMERCIAL).

## Time to first success (≤15 min)

1. Open the product directory / surface for **spl-pay-per-suite**.
2. Follow Install (or use the already-wired test command in the manifest).
3. Run the default test or Usage example - expect a clear pass or an honest toolchain block (no fake green).

Cold-start target: **≤ 15 minutes** on a clean machine with documented runtimes.

