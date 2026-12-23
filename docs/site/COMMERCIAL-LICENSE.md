# Commercial license - Slid Phi Labs

Owner: Corey Ptaszenski / Slid Phi Labs  
Inbox: corey@slidphilabs.com  
Machine-readable: https://www.slidphilabs.com/licensing.json  
Public specialist machine: https://www.slidphilabs.com/specialist

## Plain English (read this first)

**Dual-licensed products** (copyleft or a paid commercial grant) include pulsar, PCC, CuNi, Chamber SDK, Agent-Rider source, Warrant source, TNSSRC, and related public trees. You pick the open license, or you pay a commercial grant and ship closed. Compression runs every pathway we own on that grant. npm and MCP are clients.

**Exception - PSI is commercial-only.** PSI Meter, PSI Org, and PSI Embed are seats / grants, not an AGPL offer. Pre-2026-10-28 AGPL copies of psi stay AGPL for those versions only; current tree = Slid Phi Labs Commercial License. PERsiST usage rates are set: **$0.25/session** + **$1.00 per 1M tokens saved**. Meter **$79/mo | $790/yr**; Org **$199/mo**; Embed **$990/product/yr**; Lab Pass **$899/yr**. Free: 5,000 tokens/day written to memory. Do not advertise an AGPL lane for current PSI. Full machine terms: `/licensing.json`. Repo: https://github.com/ceedot-rock/psi/blob/main/LICENSE

pulsar is GPL-3.0-or-later, or SKU `pulsar-exception` at **$490/year** for one closed product, one year, via the unified grant. CuNi is AGPL-3.0-or-later, or SKU `cuni-exception` at **$490/app/year** via the unified grant. Chamber SDK, Warrant, and Agent-Rider source are AGPL-3.0-or-later, or the unified grant at **$490/product/year**. Chooser files live in each repo as `LICENSE`.

PCC: Mosaic is a lossless compression codec and research from Slid Phi Labs. Source is dual-licensed.

Chamber ($9/month | $99/year; 24-hour try; opening already-sealed blobs free forever; sealing not metered), Agent-Rider (Solo $12/month, 1 identity, 500 verifications/month | Team $49/month, 10 identities, 5,000 verifications/month, Warrant included | Fleet $199/month, 100 identities, 50,000 verifications/month, Warrant + fleet watch included; overage $0.025 per verification, customer-set monthly cap default 2x plan price, alert at 80%), and Lab Pass ($899/year: Chamber year + Rider Solo year + PSI Meter 1 seat year + Warrant add-on year; parts sum $1,089; PCC/compression out; no monthly version) are paid product seats. CuNi's playground is free; shipping CuNi in a closed app is $490/app/year (SKU `cuni-exception`).

The production engine is private. A $199 OSS-support SKU is help, not a license, unless the invoice says otherwise.

## Choose a licensing tier

- **Developer** — Study, modify and share published code under the license for that release. Businesses can use this tier when they meet those terms. For hosted tools, use the listed demo or trial where available.
- **Commercial** — Choose a seat or metered plan for hosted use. For closed distribution beyond the public license, request a written grant covering your product and version. A subscription alone gives no embedding rights.
- **Enterprise** — Ask about 10 or more seats, private deployment, support commitments or multi-product distribution. Availability, pricing and rights depend on the signed agreement.

This guide applies across the lab. Each release license, service agreement or written grant controls. Some products offer only a subset of these tiers. PSI is commercial-only. Private engines, credentials and customer data remain excluded.

## Product-specific terms

**Public demo / copyleft.** pulsar is GPL-3.0-or-later. CuNi is public. The zeros demo (all-zero data -> 8 bytes) is a public specialist on `POST /api/specialist`. You may run, study, and share those trees under their own licenses.

**Paid closed-source exception.** To ship pulsar or CuNi **inside a closed-source product**, you need a written exception. Pay the matching SKU; the invoice is the grant.

   - pulsar exception: `$490 / year` | SKU `pulsar-exception` | https://www.slidphilabs.com/pay?sku=pulsar-exception
   - CuNi exception: `$490 / year` | SKU `cuni-exception` | https://www.slidphilabs.com/pay?sku=cuni-exception

## Unified closed-use grant schedule

Unified closed-use grant schedule for dual-licensed trees (TNSSRC, pulsar, CuNi, Chamber SDK, Agent-Rider source, Warrant source): **$490 per product per year**; **$190 for the first 10 grants** (founding rate); **$390 each for 3+ products**. **PSI Embed is separate:** **$990/product/year** (SKU `psi-embed-grant` / `psi-grant`), fair-use 1B tokens saved/year. Written grant, human-fulfilled, one product + one year per grant. Renewal at the then-current schedule price. TNSSRC grants cover **0.1.0 only**.

   The public tree stays GPL / public. The exception is extra permission for one closed product, one year.

**Access seat.** Chamber, Rider, Lab Pass, and related seats are **access**. You buy the right to use the product (or, for Chamber, to seal new JSON). You do not receive the production engine.

## What a pulsar exception grants

- Permission to link or embed **pulsar** (the public GPL compressor) into **one** closed-source product for **one year**.
- Decode of blobs that product wrote with that pulsar build.
- Support only if the invoice also lists a support SKU.

## What no paid SKU on this page grants

No SKU sells the production engine or its internals. You buy a seat or a written exception.

Without a matching invoice, you do not receive PCC encoder source, the Chamber kernel, or Agent-Rider signing keys.

## Hosted seats (access, not engine)

| Product | SKU | Price |
|---|---|---|
| Lab Pass year | `lab-pass` | $899 (Chamber year + Rider Solo year + PSI Meter 1 seat year + Warrant add-on year; parts $1,089; PCC out) |
| PSI Meter | `psi-meter` / `psi-meter-year` | $79 / month | $790 / year |
| PSI Org | `psi-org` | $199 / month |
| PSI Embed | `psi-embed-grant` | $990 / product / year |
| PERsiST session | `persist-session` | $0.25 / session |
| PERsiST tokens saved | `persist-saved-1m` | $1.00 / 1,000,000 tokens saved |
| Chamber month / year | `chamber-month` / `chamber-year` | $9/$99 |
| Agent-Rider Solo / Team / Fleet | `rider-solo` / `rider-team` / `rider-fleet` | $12 / $49 / $199 per month |
| Warrant add-on | `warrant-addon` | $8 / month to Solo ($80/year); included in Team and Fleet |

PCC: Mosaic is a lossless compression codec and research from Slid Phi Labs.

After Stripe, claim on https://www.slidphilabs.com/access.

## Public specialist machine

`POST /api/specialist` looks at your bytes and points you at the matching product.

- A file of zeros: compressed here, free demo, 8 bytes, original restored.
- Text you want to run yourself: download pulsar, or pay `pulsar-exception` to put it in a closed app.
- Everyday files: PCC: Mosaic, a lossless compression codec from the lab. Source is dual-licensed.

gzip, brotli, xz, and bzip2 are other compressors we publish numbers against. They are not included in what you buy.

## Usage caps and caveats (no-loss rule)

Every hosted or metered product carries a hard allowance; overage is
metered or throttled, never free. Source licenses (closed exceptions,
psi seats) cost nothing per copy, so they carry no usage cap - one
product, one term, as written above.

| Product | Allowance | Overage |
|---|---|---|
| Warrant | 3 warrants + 10 receipts/operator/day free | Warrant add-on required above free tier |
| Chamber | automated fair-use rate limits | sustained bulk use moves to metered/enterprise |
| Rider identity | per-seat issuance | extra seats per tier |
| Support $199 | scope and window fixed in the invoice before work starts | extra work re-quoted |
| Consulting | $175/hour, 2-hour minimum, scoped SOW | extra time re-quoted |

Minimums: card charges start at $1; API-created amounts below $0.50
are rejected. Refunds per refund-policy. Abuse (credential sharing,
seat resale, scraping to evade metering) terminates the seat without
refund.

## Commercial and enterprise pricing on request

Volume seats (10+), private deploy, SLA-backed production, and
anything above plan allowances: email corey@slidphilabs.com with
subject "Enterprise pricing". We reply with invoice, ACH/wire, or
Stripe terms. Nothing enterprise is sold self-serve.

## Warranty

AS IS. No warranty of merchantability, fitness, or non-infringement.
