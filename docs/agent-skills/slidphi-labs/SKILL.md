---
name: slidphi-labs
description: Discover and use Slid Phi Labs — lead PSI (memory/meter) then Agent-Rider, with Warrant, Chamber, CuNi, and PCC compression. Dual doors Stripe (humans) and x402 (agents). Use when an agent needs persistent memory, signed identity, seal JSON, exact multi-language emit, compress, or lab catalog/pay.
version: 1.2.0
---

# Slid Phi Labs

Cherry Hill, NJ. Corey Ptaszenski. Inbox corey@slidphilabs.com.

**Lead order: PSI → Rider.** PSI is the memory/meter line; Agent-Rider is the signed agent name. Storefront also: Warrant, Chamber, CuNi, PCC, TRUSTREAM.

## Agent Quickstart (mirror)

See live https://www.slidphilabs.com/llms.txt and https://www.slidphilabs.com/SKILL.md — PSI then Rider. 402 OK; live settle via XPay in flight. Do not invent a completed debit — XPay is in flight. File sharing coming next — not live.

## Discover first

```bash
curl -sL https://www.slidphilabs.com/api/agent
curl -sL https://www.slidphilabs.com/llms.txt
curl -sL https://www.slidphilabs.com/.well-known/mcp/server-card.json
```

| Door | URL |
|------|-----|
| Site | https://www.slidphilabs.com |
| PSI / PERsiST | https://www.slidphilabs.com/persist |
| Products | https://www.slidphilabs.com/products |
| Humans | Stripe https://www.slidphilabs.com/pay |
| Agents | x402 POST https://www.slidphilabs.com/api/x402-products |
| MCP | POST https://www.slidphilabs.com/mcp · `npx -y @slidphi/spl-pay-per-suite mcp` |
| Smithery MCP | https://smithery.ai/servers/slidphi/lab |
| Lab verbs | https://spl-lab-agent.fly.dev/healthz  check · translate · squeeze |

## What each product is

| Product | It is | Pay |
|---------|-------|-----|
| PSI | Lead memory/meter (spend log + thrift). Meter seats fold PERsiST allowances. | Meter **$79**/$790 · Org **$199**/mo · Embed **$990**/yr · SKUs `psi-meter` / `psi-org` / `psi-embed-grant` |
| PERsiST | Empty-start folded memory face on `/persist`. | On sale **$0.25**/session + **$1**/1M tokens saved · free 5k folded tokens/day · SKUs `persist-session` / `persist-saved-1m` |
| Agent-Rider | Signed agent identity, trust, credits, MCP. Official remote is Fly. | Solo $12/mo ($120/yr) · Team $49/mo ($490/yr) · Fleet $199/mo ($1,990/yr) |
| Warrant | Mandate + receipts bound to a Rider | $8/mo · $80/yr add-on to Solo, included in Team/Fleet |
| Chamber | Two-key JSON seal. AES-256-GCM. One share is useless. | $20/mo · $200/yr |
| Lab Pass | Chamber year + Rider Solo year + PSI Meter seat + Warrant add-on year. PCC out. | **$899**/yr (parts $1,190) |
| PCC | Lossless compressor served through your tools. Send a file, restore every byte. Dual-licensed. | Metered **$0.25**/GB, first 1 GB free once per IP (lifetime), SKU `suite` **or** Pro $25/mo (100 GB included, then $0.20/GB), checkout sku `pcc-pro` |
| TRUSTREAM | Live residual pipe for logs/SIEM on a PCC seat | Included with PCC |
| CuNi | One program, 53 targets, same stdout or refuse. Bank paste N get X. | Studio $0 · closed-app $490/yr |

Official Silesia 12 (211,938,580, DECODE_OK): pulsar 2.5.0 **55,745,438** · PCC pcc-0.12.1 **51,498,645**. gzip-9 67,631,990. xz-6 still smaller. Not a #1 claim.

Lab proof claims for PSI (not a customer guarantee): Oct 2026 lab profile ~124:1 in/out, ~94% cache; live corpus cites ~95.8% cache / ~84.8% cost-basis. Keep cache / cost / fold-demo / diet / avoid as separate headlines.

## Agent pay

1. POST `/api/x402-products` `{"sku":"psi-meter"}` (or `chamber-year`, `rider-solo`, …)
2. HTTP 402 → pay USDC (Solana or Base) → retry with `X-PAYMENT`
3. Open `access_url` or GET `/api/access-verify?claim=<token>&product=<sku>`

Humans: POST `/api/checkout` `{"sku":"...","rail":"stripe"}` · `/pay?sku=psi-meter` · `psi-org` · `psi-embed-grant`.

Hosted calls: check $0.05 (first 100/month free), translate and ingest $0.10, money, time, and parity $0.25, chain and ship $0.50, audit $1.00, squeeze $0.10.

## Install

```json
{ "mcpServers": { "slid-phi": { "url": "https://www.slidphilabs.com/mcp" } } }
```

npm: `slid-phi` · `spl-pay-per-suite` · `json-chamber-mcp`. pypi: `json-chamber`.

## Honesty locks
- Lead with PSI, then Rider — not Rider+PCC as co-leads.
- PCC remains compressor-only.
- TeachAid / SPU is suspended / residual — not on sale.
- Prices as-of raised book 2026-11-30 / pricing.json 2026-12-02. If a page disagrees, pricing.json wins.
