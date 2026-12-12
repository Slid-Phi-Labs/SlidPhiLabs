# Lab betterment x10 - ArN 0.9.8 cohesion (`BETTERMENT-LAB-10-098`)

Started: 2026-12-02  
Scope: entire Slid Phi Labs sell + agent + discovery honesty after ArN 0.9.8-os engines land  
Branch: `betterment/x10-lab-098` (worktree `%TEMP%\spl-lab-betterment-wt` from `origin/main`)  
Prior seal: `docs/lab-ledger/BETTERMENT-LAB-10.md` (2026-12-01; **never pushed** - origin/main still carried the old sheet)  
Gates: **no git push, no Fly deploy, no Stripe**

## Pass 0 - Audit

**Score: 52 / 100**

Origin/main tip `9bcfd7e8` mixed a raised human sheet (`pricing.html`, `products.html`, `humans.txt`, `platform.json`, parts of `llms.txt`) with a stale machine SoT and agent APIs. Strangers reading HTML saw $79 / $899 / $0.25; agents hitting `pricing.json`, `GET /api/agent`, `buy.js` FALLBACK, and `spl-pay-per-suite` still saw $25 / $495 / $0.05.

### Contradictions found

| Area | Stale (main) | Raised (human pages / prior local seal) |
|---|---|---|
| PSI Meter | $25 / $250 | $79 / $790 |
| PSI Org | $79 | $199 |
| PSI Embed | $490 | $990 |
| Lab Pass | $495 | parts $650 | $899 | parts $1,190 |
| Suite unpaid meter | $0.05/GB | min $0.05 | bulk $0.04 | $0.25/GB | min $0.25 | bulk $0.20 (align Door 1) |
| PERsiST | "not on sale / rates unset" | on sale $0.25/session + $1.00/1M saved |
| ArN version | `0.7.0-os` in DISCOVERY / agents.json / llms catalog | live `0.9.7-os`; `0.9.8-os` engines landing |
| Engines | Warrant/Tollkeeper/PERsiST/AgentHQ only as lab shops | 0.9.8 first-party in-OS; HQ Stripe create stays lab `/hq` |
| `spl-pay-per-suite` package.json | duplicate `free_window` + 5¢ | single lifetime window + 25¢ |

### Named 10 fixes

01. Heal `pricing.json` SoT (math, suite, lab_pass, psi_spend, persist, rule)  
02. Raise suite meter to 25¢ in site `suite-pricing.js` + `@slidphi/spl-pay-per-suite`  
03. `buy.js` FALLBACK cents  
04. `payments-rails.js` SKU cents + suite meter  
05. `api/agent.js` catalog + one_liner + suite_pricing  
06. `agents.txt` / `llms-full.txt` PERsiST + SKU cheat sheet  
07. ArN `0.9.7-os` / `0.9.8-os` engines in DISCOVERY / agents.json / llms.txt / ai.txt  
08. Lab Pass $899 across human money + license surfaces  
09. Align price-sweep / suite-pricing tests + `pricing-data.mjs` mirror  
10. Seal this journal  

## Passes 1-10

| Pass | SHA | What |
|---|---|---|
| 1 | `b5a29fb5` | `docs/site/pricing.json` - PSI 79/790, Org 199, Embed 990, Lab Pass 899/parts 1190, suite 0.25, PERsiST rates set |
| 2 | `19eae9e0` | `docs/site/api/suite-pricing.js` + `packages/spl-pay-per-suite` (quote/README/package.json/mcp-server/tests) - 25¢, drop duplicate `free_window` |
| 3 | `3aa6431d` | `docs/site/assets/buy.js` FALLBACK: psi-meter 7900 | psi-org 19900 | psi-meter-year 79000 | lab-pass 89900 |
| 4 | `e8c2badf` | `docs/site/api/lib/payments-rails.js` matching cents + suite rate_cents 25 |
| 5 | `b9f8e6e6` | `docs/site/api/agent.js` STANDING + one_liner + suite_pricing; notes ArN 0.9.7-os |
| 6 | `0aa1e8b5` | `docs/site/agents.txt` + `llms-full.txt` - PERsiST on sale; psi-meter 79/790 |
| 7 | `7602af66` | `DISCOVERY.md` | `agents.json` | `llms.txt` | `ai.txt` - 0.9.7 live / 0.9.8 engines (Warrant, Tollkeeper, PERsiST memory, AgentHQ coord; HQ Stripe on lab `/hq`) |
| 8 | `def3b0e8` | Lab Pass $899 + PERsiST honesty on lab-pass/access/license/pay/wiki/SKILL/licensing/metadata/welcome/mcp-catalogs/persist/products/... |
| 9 | `16eb9ff4` | `price-sweep.test.mjs` | `suite-pricing.test.mjs` | `check-prices.mjs` | `assets/pricing-data.mjs` |
| 10 | branch tip | Seal journal (this file; `git log -1 --oneline`) |

## Verify (local)

- `node --test docs/site/api/lib/price-sweep.test.mjs` -> **22/22**  
- `node docs/site/api/suite-pricing.test.mjs` -> **OK**  
- `cd packages/spl-pay-per-suite && npm test` -> **16/16**  
- Grep sell/agent paths: Lab Pass **$899**, parts **$1,190**, suite **$0.25**, PSI Meter **$79**, no live **$495** on primary doors  

## Residual (owner / later loop)

- **No push / no Fly** - live `www.slidphilabs.com` still serves pre-heal tip until owner deploys  
- Stripe Price objects may still be old IDs; checkout can fall back - Stripe edits gated  
- Wiki `/wiki/psi` still cites Meter $25 / Embed $490 / Lab Pass $495 in body copy  
- `scripts/render-platform.mjs` Lab Pass generator strings still $495 (regenerate wiki when convenient)  
- `projects.json` / `updates.json` historical blurbs; blog archive intentionally keeps old ¢ rates  
- `api/bench.js` comment still says 5¢ (bench page, not checkout SoT)  
- Dirty tree `work/sue-v2-labwide-attack` untouched (worktree isolation)  
- Confirm live x402/suite charges at 25¢ after deploy  
- ArN host discovery (`spl-arn.fly.dev/llms.txt`) is source of truth for OS facts; lab file now points there for 0.9.x  

## Out of scope / gated

No push. No Fly. No Stripe product edits. No HN. No DNS. Dirty `sue-v2` tree left alone.
