# Slid Phi Labs

[![Audited checks](https://github.com/Slid-Phi-Labs/SlidPhiLabs/actions/workflows/audited-checks.yml/badge.svg)](https://github.com/Slid-Phi-Labs/SlidPhiLabs/actions/workflows/audited-checks.yml)
[![License: AGPL-3.0-or-later / Commercial](https://img.shields.io/badge/license-AGPL--3.0--or--later%20%2F%20Commercial-blue)](LICENSE)

We build tools that check. **ArN** is the product OS for team agent operations, with workspaces, mandates, metering, and receipts. **CuNi** runs one program across language targets and checks that the output matches byte for byte. **PSI/PERsiST** provides governed memory and token measurement in ArN and through PSI Meter seats.

This repository is our public website, its API, and the npm clients. It is dual-licensed: AGPL-3.0-or-later, or a paid commercial grant. If you are an agent, start with https://www.slidphilabs.com/llms.txt | discovery map https://www.slidphilabs.com/DISCOVERY.md | machine card https://www.slidphilabs.com/agents.json.

Prices below match https://www.slidphilabs.com/pricing.json as of 2026-12-02. If they ever disagree, pricing.json wins.

| Surface | URL |
|---|---|
| Website | https://www.slidphilabs.com |
| Agents (GEO) | https://www.slidphilabs.com/llms.txt | /agents.txt | /ai.txt | /api/agent |
| Products | https://www.slidphilabs.com/products |
| Pricing | https://www.slidphilabs.com/pricing |
| ArN product OS | https://spl-arn.fly.dev | https://spl-arn.fly.dev/llms.txt |
| MCP | https://www.slidphilabs.com/mcp |
| npm | https://www.slidphilabs.com/npm |
| pulsar (free compressor) | https://github.com/ceedot-rock/pulsar-best |

## Products

| Product | What it is | Price |
|---------|------------|-------|
| **ArN** | Product OS: workspaces, MandateChain, meter tokens, MCP/OAuth, Outcome Bonds. Engines under 0.9.8-os: Warrant, Tollkeeper, PERsiST memory, AgentHQ coord. | https://spl-arn.fly.dev | lab meter tokens 1 = $0.01 (packs 1k/$10 | 10k/$79 | 100k/$690) |
| **CuNi** | Write one program. Python, Go, and JavaScript must print the same result, or it refuses. | Studio $0 | hosted checks from $0.05 | closed-app grant $490/yr |
| **PSI** | Governed memory and token measurement powered by PERsiST. | Meter $79/seat/mo | $790/seat/yr | Org $199/mo | Embed $990/product/yr |
| **Agent Rider** | A signed name for any agent, so you know which agent acted. Anyone can check it on the public keys. | Solo $12/mo | Team $49/mo | Fleet $199/mo |
| **Warrant** | Writes down what an agent may do (hosts, actions, spend cap), then files the receipt. Also an ArN in-OS engine. | $8/mo add-on to Rider Solo ($80/yr) | included in Team and Fleet |
| **AgentHQ** | Claim -> pay -> activate for agent seats on the lab site. | $29.99 activate path (see /hq) |
| **Chamber** | A two-key lock for JSON. One key alone opens nothing. You keep the sealed file. | $20/mo | $200/yr | opening a sealed file is free |
| **Lab Pass** | Chamber, Rider Solo, a PSI Meter seat, and the Warrant add-on, all for a year. Compression is not included. | $899/yr (parts sum $1,190) |
| **PCC** | Hosted lossless compression. Send a file, get a smaller one back, restore every byte. | First 1 GB free once per address, then $0.25/GB | Pro $25/mo (100 GB, then $0.20/GB) |
| **TNSSRC** | Our compressor that runs on your own machine. Silesia: 43,724,575 bytes (about 43.72M). Beats xz-9. Not a #1 claim. | AGPL $0 | closed grant $369/yr |
| **TRUSTREAM** | The same compression, for live logs and streams. | Included with PCC |
| **pulsar** | Free GPLv3 compressor you run yourself (binary and source). | Free | $490/yr to embed in a closed product |

The free gigabyte for compression is once per address, for life. It does not reset each month. Compare plans: https://www.slidphilabs.com/compare

## npm

```bash
npm i @slidphi/spl-pay-per-suite
npx -y @slidphi/spl-pay-per-suite mcp
```

These packages call the live host: `compress()` / `decompress()` / `zip()` / `unzip()`. A `.pcc` file is our zip. Dual-licensed.

## Status

See [STATUS.md](STATUS.md) | [CHANGELOG.md](CHANGELOG.md) | [SECURITY.md](SECURITY.md). Inbox: corey@slidphilabs.com

## Agents: getting a license

Two legal ways to use the npm clients. Pick one.

1. **Free (AGPL-3.0-or-later).** Install and use. No key, no payment. Hosted compression: first 1 GB free once per address, then $0.25/GB.
2. **Paid grant: buy a PCC seat.** A live seat covers commercial use of the surface (LICENSE.COMMERCIAL): PCC Pro $25/mo (100 GB/mo included, then $0.20/GB) or PCC Pro $250/yr. Legacy gc-* seats are retired; the meter is $0.25/GB of input after the 1 GB lifetime allowance.

Agents buy machine-to-machine with x402 (USDC on Solana or Base): `POST /api/x402-products {"sku":"pcc-pro"}` -> HTTP 402 says where to pay -> retry with `X-PAYMENT` -> `claim_token` (`spl1....`, 45 days). (legacy `gc-*` SKUs are retired and map to PCC Pro / the meter.) The claim token **is** the API key: `compress(buf, { apiKey: claim })`. Bad/expired claim -> HTTP 401 `invalid_claim`, never a silent free-tier downgrade. Live settle via XPay is in flight - do not invent a completed debit.

## License

Site and clients: see LICENSE. pulsar is GPLv3. CuNi is AGPL-3.0-or-later or Commercial. The hosted encoder stays here.

## Time to first success (<=15 min)

1. Open the product directory / surface for **slid-phi**.
2. Follow Install (or use the already-wired test command in the manifest).
3. Run the default test or Usage example - expect a clear pass or an honest toolchain block (no fake green).

Cold-start target: **<= 15 minutes** on a clean machine with documented runtimes.

