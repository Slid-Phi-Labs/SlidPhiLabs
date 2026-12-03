# Lab betterment ×22 — whole lab (`BETTERMENT-LAB-22`)

Started: 2026-12-02  
Scope: whole lab — site + docs + agents + discovery (post #175 price honesty)  
Branch: `betterment/x22-lab` (worktree `%TEMP%\spl-lab-x22-wt` from `origin/main` @ `43778eaa`)  
Prior: PR #175 last-pass price honesty live; discovery ×12; LAB-10-098  
Gates: **no git push, no Fly deploy, no Stripe, no HN** until explicit go  

Harness: `.betterment.json` · `test_cmd` `node docs/site/scripts/check-prices.mjs` · `bench_cmd` `node --test docs/site/api/lib/price-sweep.test.mjs`

## Pass 0 — Audit

Three parallel audits (site discovery · agents/docs · products/live):

| Audit | Path | Grade / headline |
|-------|------|------------------|
| Site | `%TEMP%\lab-x22-audit-site.md` | ~89 — dollars honest post-#175; products allotment/TeachAid/dead host; pps IP twin; robots `/pay`; agents.txt pilot |
| Agents | `%TEMP%\lab-x22-audit-agents.md` | Skills/ledger/STATUS still on retired $495/$25; TeachAid “live”; slid-llm corpus stale |
| Products | `%TEMP%\lab-x22-audit-products.md` | buy.js PERsiST unset; warrant year SKU; wiki free-window; GitDepot CTAs; ArN redeem gap (other repo) |

Merged backlog: `%TEMP%\lab-x22-backlog.md` (22 ranked fixes).

## Passes 1–22

| Pass | SHA | What |
|------|-----|------|
| 1 | `eddafade` | `/products` PSI card → 500 sessions + 50M tokens saved · PERsiST on sale |
| 2 | `a7df7603` | `/products` TeachAid → suspended / not on sale |
| 3 | `c8c2845f` | Dead `psi.slidphilabs.com` → `/persist` |
| 4 | `6591762e` | `buy.js` PERsiST unset → on sale $0.25/session + $1/1M |
| 5 | `ef1add2e` | Warrant year CTA → `warrant-addon-year` |
| 6 | `1508565a` | `pps/index.html` once per address (match `pps.html`) |
| 7 | `bd9b5751` | Lab Pass $899 in agent-rider skill + root `package.json` |
| 8 | `12ab59fa` | TeachAid agent / AdSwarm / skill → suspended residual |
| 9 | `7454ae15` | `slid-llm` corpus raised book + PERsiST on sale |
| 10 | `1383e582` | Ledger financial/b2b PSI/Chamber → Meter $79/$790 · Org $199 · Embed $990 · Lab Pass $899 |
| 11 | `9c7e64d8` | `robots.txt` allow `/pay` (sitemap + meta agree) |
| 12 | `30f2e683` | `agents.txt` 4a SPL-ArN-pilot2026 `/claim` |
| 13 | `b3614a46` | `chrome.js` on `/persist` + `/hq` (?v=58) |
| 14 | `8dc2875e` | `llms.txt` mojibake → ASCII placeholders |
| 15 | `0b96960f` | `wiki/pcc` once per address lifetime |
| 16 | `799d3203` | `wiki/psi` PERsiST on sale (drop unset) |
| 17 | `c8843a7c` | compare/demos/press free-window once per address + press PERsiST on sale |
| 18 | `7461701e` | GitDepot buy CTAs + `gitdepot` / `gitdepot-year` SKUs in pricing.json |
| 19 | `ad4672b8` | slidphi-labs skill PSI-first + new `docs/agent-skills/psi/SKILL.md` |
| 20 | `2111422c` | Ledger suite $0.25/GB · Warrant $8/$80 · STATUS.md PSI-first |
| 21 | `c0731c04` | `licensing.json` Embed $990 · hand-sync `assets/pricing-data.mjs` |
| 22 | `9cea287b` | `SECURITY.md` supported-versions + PERF/abuse stamp |

Commit order on the branch interleaves 8 after 10 and 19 before 18 (parallel subagents); SHAs above are authoritative.

## Verify (local)

- `node docs/site/scripts/check-prices.mjs` → **PASS** (62 assertions, 69 math values)  
- `node --test docs/site/api/lib/price-sweep.test.mjs` → **22/22**  
- Mid-loop gate fails on passes 17–18/20 were from `pricing-data.mjs` lag after pass 18 SKU rename; restored in pass 21  

## Residual (owner / later)

- **No push / no Fly** — live site still serves pre-x22 tip until explicit go  
- **ArN redeem:** live `POST /api/tokens/redeem` returns `promo_code_required` for returning users; register+promo still credits $20. Fix lives in Agent-Rider-Network / `spl-arn` (deferred)  
- AwLPay Pro/L33t checkout SKUs still missing from rails  
- `lab-board/**/package.json` missing `version` (P2 hygiene)  
- Shadow `site/products.html` (non-live) still Rider-first — do not redeploy  
- Board minutes still raw LEDGER dumps (P2)  
- Rider in-tree $13.31…$631 ladder vs public $12/$49/$199 — decision still open  
- Chrome `?v=` skew on some secondary pages; persist/hq pinned to 58  

## Out of scope / gated

No push. No Fly. No Stripe product edits. No HN. No DNS. Local dirty `work/sue-v2-labwide-attack` tree left alone.
