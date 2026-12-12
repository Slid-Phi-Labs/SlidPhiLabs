# Lab betterment x10

Started: 2026-12-01  
Scope: entire Slid Phi Labs sell + agent + board/package honesty (site, payments, skills, STATE, packages)  
Gates: **no git push, no Fly deploy, no Stripe, no HN**

## Loop shape

0. Pass 0 audits (site / board-packages / products-agents) -> temp journals  
1-10. Concrete local fixes from that backlog  
Seal: this file

## Pass 0 - Audit (complete)

Audits (read-only):

- `%TEMP%\lab-betterment-site-audit.md` - pricing.json vs HTML/llms/agents/buy/rails; Lab Pass $495 / PSI $25 ladder; suite 5¢ vs Door 1 25¢; encoding junk  
- `%TEMP%\lab-betterment-board-audit.md` - free_window duplicate; SECURITY Bearer theater; missing package versions/exports; PERF pending  
- `%TEMP%\lab-betterment-products-audit.md` - STATE email CF-park + corrupted product-book line; agent-rider Lab Pass $495; PSI-first skill gap  

## Backlog (10 passes)

01. [DONE] [P0] Heal `docs/site/pricing.json` internals (`math.lab_pass_year` 899, `parts_sum` 1190, `suite.usd_per_gb_after_free` 0.25, rule string)  
02. [DONE] [P0] Sync agent surfaces: `llms.txt` (prices + mojibake) | `agents.txt` | `ai.txt` | `agents.json` | `api/agent.js`  
03. [DONE] [P0] Sync human money pages: `pricing.html`, `products.html`, `lab-pass.html`, `persist.html`, `access*`, wiki lab-pass/psi, license/humans/metadata  
04. [DONE] [P0] Checkout honesty: `assets/buy.js` FALLBACK cents | `payments-rails.js` lab-pass blurb + suite `rate_cents` 25 | `suite-pricing.js`  
05. [DONE] [P0] `packages/spl-pay-per-suite`: remove duplicate `free_window`; raise unpaid meter **5¢->25¢** (bulk 20¢, min $0.25) to match Door 1; tests 16/16  
06. [DONE] [P0] `lab-board/dashboard/SECURITY.md` - open local lab seat honesty (no fake Bearer)  
07. [DONE] [P0] `psi/interlink/STATE.md` - Workspace email policy; restore product-book dollar line  
08. [DONE] [P0] `docs/agent-skills/agent-rider/SKILL.md` - Lab Pass **$899/yr**  
09. [DONE] [P1] Package hygiene: add `version: 0.1.0` to six lab-board packages; `@slidphi/sdk` `exports`; `phi-rest` `main`  
10. [DONE] [P1] `STATUS.md` stamp 2026-12-01 - PSI-first kickoff; inbox Workspace; pointer to this journal; suite-pricing + catalog tests green  

## Journal

- 2026-12-01 Pass 0: three parallel audits written to `%TEMP%`  
- 2026-12-01 Passes 1-4: price script + leftovers heal across `docs/site` sell/agent paths  
- 2026-12-01 Pass 5: suite meter package + site `suite-pricing` aligned to **$0.25/GB**; `npm test` 16/16; `node --test suite-pricing.test.mjs` pass  
- 2026-12-01 Passes 6-8: SECURITY / STATE / SKILL  
- 2026-12-01 Passes 9-10: package.json fields + STATUS  
- 2026-12-01 **SEALED** - no push, no Fly, no Stripe  

## Verify (local)

- Grep sell paths: no `$495`, no `$25/seat`, no `Parts sum $650`, no `Org $79` as live PSI Org  
- `buy.js` FALLBACK: psi-meter 7900 | psi-org 19900 | psi-meter-year 79000 | lab-pass 89900  
- `spl-pay-per-suite` `agentic.suite_pricing.free_window` -> `lifetime-per-address` (single key)  
- Dashboard / sdk / phi-rest / pay-per-suite tests green on this host  

## Still open (owner / later loop)

- Deploy Fly so live `www.slidphilabs.com/llms.txt` matches local raised sheet  
- Stripe Price objects if checkout still falls back on missing Price ids  
- `site/` mirror quarantine (non-canonical usage shop)  
- Broader SECURITY template batch on pure libs; PERF Wave-B copy-in  
- slidphi-labs skill + glama.json PSI-first catalog (products audit P0-LEAD)  
- CuNi 53 vs 144 seat taxonomy; Rider 3-tier vs 5-tier footnote  
- TeachAid disputed $6 vs $9 - leave disputed; keep suspended on public doors  
- Confirm live x402/suite charges at 25¢ after deploy (billing change vs prior 5¢ package)  

## Out of scope / gated

No push. No Fly. No Stripe product edits. No HN. No DNS.
