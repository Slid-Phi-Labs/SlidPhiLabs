# BETTERMENT-DISCOVERY-12 - x6 lab half (site discovery GEO/SEO/DEO/NEO)

**Date:** 2026-12-02  
**Branch:** `betterment/x12-discovery-lab`  
**Worktree:** `%TEMP%\spl-token-deploy-wt`  
**Base:** `origin/main` @ `3093ec65` (PR #169 site x10 merged)  
**Surface:** `docs/site` discovery files + root `README.md` + `GET /api/agent`  
**Pair:** ArN half of x12 is out of this worktree.  
**Gates:** commit + push + PR. No Fly.

## Pass 0 - audit scores

Rubric: stranger can find lead order, ArN 0.9.8 engines-under-OS, and SoT prices (PSI 79/790, Org 199, Lab Pass 899, suite 25¢, token packs) without inventing facts.

| Surface | Human | Agent | Notes |
|---------|------:|------:|-------|
| `llms.txt` | - | 86 | Strong PSI/Rider/ArN; **UTF-8 BOM**; `/v1/x402` drift vs `/api` |
| `agents.txt` / `ai.txt` | - | 88 / 85 | Lead + ArN OK; token packs missing from SKU sheet |
| `humans.txt` | 90 | 82 | Prices OK; no token packs line |
| `agents.json` | - | 62 | suite.`window`=`calendar_month` vs lifetime plain; **sku_cheat_sheet Lab Pass $495**, psi-org $79, embed $490, pcc-pro $79 |
| `.well-known/agents.*` | - | 40 | Lab Pass **$495**, lead **rider**, updated 2026-10-15, "1 GB/mo" |
| `platform.json` | 80 | 84 | Good one_liner; `agent_platform` missing ArN/Tollkeeper engines |
| `api/agent.js` | - | 72 | `updated` 2026-11-28; no ArN roster; free-once-per-**IP** |
| `DISCOVERY.md` | 88 | 88 | Solid map; token-pack SoT line thin |
| `robots.txt` | - | 90 | Allows GPTBot/Claude/etc + `/api/agent` |
| `sitemap.xml` | 55 | - | Many lastmods 2026-10-15; discovery locs thin |
| Root `README.md` | 48 | 55 | Lab Pass **$495**; Rider-first; no PSI/ArN lead; prices as-of 2026-11-13 |
| `docs/site/README.md` | 20 | - | GID stub |
| **Overall** | **~68** | **~72** | Combined **~70** |

## Passes 1-6 (one concrete honesty/alignment fix each)

| Pass | Engine | Fix |
|---:|---|---|
| 1 | NEO | Strip UTF-8 BOM from `docs/site/llms.txt` |
| 2 | GEO | Heal `agents.json`: suite `window`/`free_window`=`lifetime-per-address`, `min_paid_usd`=0.25; sku_cheat_sheet SoT (psi-org 199, embed 990, pcc-pro 25/250, lab-pass 899); add `token_packs`; version 2.6.1 |
| 3 | DEO | Rewrite `.well-known/agents.txt` (Lab Pass $899, lead PSI, ArN 0.9.8, token packs); sync `.well-known/agents.json` <- `agents.json` |
| 4 | Human / GEO | Root `README.md`: PSI->Rider lead, ArN OS, Lab Pass **$899**, discovery URLs, prices as-of **2026-12-02** |
| 5 | DEO | `api/agent.js` v1.28.0: `updated` 2026-12-02, `agent_os` + 0.9.8 note, ArN/Tollkeeper roster, storefront ArN, per-address free tier, `@slidphi` npx |
| 6 | GEO + NEO/SEO | Token packs in `llms.txt` / `agents.txt` / `ai.txt` / `humans.txt` / `DISCOVERY.md`; `platform.json` agent_platform ArN engines; replace stub `docs/site/README.md`; sitemap lastmods 2026-12-02 + discovery locs; align llms x402 door to `/api/x402-products` |

## Post scores (Pass 6)

| Surface | Human | Agent |
|---------|------:|------:|
| `llms.txt` | - | 94 |
| `agents.txt` / `ai.txt` | - | 93 / 91 |
| `humans.txt` | 94 | 90 |
| `agents.json` + `.well-known` | - | 93 |
| `platform.json` / `api/agent` | 90 | 92 |
| Root + site README | 90 | 88 |
| `sitemap` / `robots` | 88 | 90 |
| **Overall** | **~91** | **~92** | Combined **~91.5** |

Δ combined **~70 -> ~91.5** (+21.5).

## Verify (local)

- No UTF-8 BOM on `llms.txt`
- `agents.json` / `.well-known/agents.json`: lab-pass **899**, psi-org **199**, suite window **lifetime-per-address**, token_packs unit `1 token = $0.01`
- Grep discovery doors: no live Lab Pass **$495** on primary surfaces touched here
- `api/agent.js` exports `updated: "2026-12-02"`, `agent_os`, roster id `arn-os`

## Residual

- Live www still needs Fly deploy of `docs/site` (not this PR's job).
- Root `site/` mirror remains a thin/stale copy vs `docs/site` (out of scope).
- `arn-tokens-*` are marketed on home/pricing HTML; confirm Stripe Price objects + `pricing.json` product rows when owner next heals money SoT.
- `llms-full.txt` still dated 2026-11-27 (full brief; not this x6).
- Nested wiki / render-platform leftovers from LAB-10 residual stay owner-gated.

## Commit / PR

- **Branch tip:** `git rev-parse betterment/x12-discovery-lab` (reported on return line)
- **PR:** https://github.com/Slid-Phi-Labs/SlidPhiLabs/pull/170
