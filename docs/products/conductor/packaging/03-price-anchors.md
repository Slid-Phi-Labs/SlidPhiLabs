# 03 — Price anchors (opened sources, named + dated)

All accessed 2026-11-28. Vendor pages change; re-open before publishing any comparison.

## Primary sources opened directly

| Vendor / page (opened with web fetch) | Figure used | Note |
|---|---|---|
| Linear — https://linear.app/pricing | Free $0; Basic $10/user-mo; Business $16/user-mo (billed yearly); Enterprise custom | Fetched page body 2026-11-28; per-user SaaS floor for team tooling |
| Cloudflare Workers — https://developers.cloudflare.com/workers/platform/pricing/ | Paid min $5/mo/account; 10M requests + 30M CPU-ms included; then $0.30/M requests, $0.02/M CPU-ms; static assets free | Fetched page body 2026-11-28; feeds the cost floor, not a competitor anchor |
| Muse — https://github.com/features/copilot/plans | Page opened 2026-11-28 (1.06 MB fetched); numeric rows below cross-checked via dated search summaries | AI-agent seat anchor |
| Internal catalog — `accountable-crew/sponsors/sources/catalog.csv` (16 lines incl. header, opened) | cuni check 10c / seats 2c / emit 25c / ingest 25c; pcc compress 25c; trustream pack 10c etc. | Lab's own x402 price list; arms/README says manifests mirror it — verified equal for the 4 cuni rows |

## Dated search summaries (secondary; named so they can be re-opened)

| Anchor | Figure | Summary source (search, 2026-11-28) |
|---|---|---|
| Muse Business / Enterprise | $19 / $39 per user-mo | Multiple Nov-2026 summaries agree (e.g. polarison.com "US prices verified November 28, 2026"; cloudzero.com Copilot cost guide) |
| Cursor Teams Standard / Premium | $40 / $120 per user-mo (Pro individual $20) | cloudzero.com + amnic.com Cursor pricing guides, checked Sep-Oct 2026 per those pages |
| Vercel Pro / Enterprise | $20 per deploying seat-mo + $20 usage credit; Enterprise custom (commonly ~$3,000+/mo per estimator pages) | dodopayments.com Vercel billing breakdown "as of November 2026"; figment.so Sep 2026 |
| Cloudflare Workers Paid (corroboration) | $5/mo min, 10M req + 30M CPU-ms, $0.30/M + $0.02/M | activepieces.com "As of November 3, 2026" — agrees with the fetched Cloudflare page |

## How the modeled Conductor prices sit against anchors

- Team $49/operator-seat-mo: above Copilot Business ($19) and Linear Business ($16) because Conductor sells governed actions + proof receipts, not editing/issue seats; nearest anchor is Cursor Teams Standard ($40). Read-only viewers free (Vercel pattern).
- Pilot $2,500/mo flat: private-deployment pilots are usually flat-fee, time-boxed; sits below reported Vercel Enterprise entry (~$3,000/mo, secondary sources) — labeled modeled, not a market statistic.
- Enterprise-Gov custom from $30,000/yr (modeled floor): no public gov list price was opened — this is an internal walk-away floor, not a competitor claim. UNANCHORED, flagged honestly.
- Arm calls keep catalog cents (2c-25c): micro-prices only work pooled as credits (M3), never as standalone invoices.

## Not claimed

No market size, growth rate, win/loss, or willingness-to-pay numbers — none were opened. No customer names.
