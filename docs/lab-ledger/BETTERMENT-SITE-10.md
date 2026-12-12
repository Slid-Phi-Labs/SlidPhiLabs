# BETTERMENT-SITE-10 - x10 site loop (ArN 0.9.8 engines honesty)

**Date:** 2026-12-02  
**Branch:** `betterment/x10-site-098`  
**Worktree:** `%TEMP%\spl-token-deploy-wt`  
**Surface:** `docs/site` (home, products, pricing, rider, persist, hq, chrome.js, llms.txt)  
**Gates:** commit on branch only. No push. No Fly (owner authorizes later).

## Pass 0 - audit scores (source walk)

Rubric: job + price + next step match (human + agent).

| Surface | Human | Agent | Notes |
|---------|------:|------:|-------|
| Home | 88 | 85 | Desk-first hero good; Warrant not framed as ArN engine; TEACHAiD still in carousel; AgentHQ missing |
| Products | 72 | 70 | No chrome.js; once-per-IP contradiction; pulsar $990 vs $490; no AgentHQ; no engines strip |
| Pricing | 78 | 82 | PSI lead copy OK; grid still PCC-first; Warrant/HQ not ArN engines |
| Rider | 84 | 88 | ArN OS clear; 8 CTAs mobile overload; engines not named |
| Persist | 86 | 80 | Clear buy path; no ArN memory-engine honesty |
| HQ | 80 | 75 | Clear $29.99 claim; no free in-OS HQ vs paid honesty |
| chrome.js | 90 | 85 | Token meter good; MORE labeled PERsiST for PSI page; Tollkeeper buried |
| llms.txt | - | 82 | Strong PSI/Rider/ArN; missing 0.9.8 first-party engines block |
| **Overall** | **82** | **81** | Combined **~81.5** |

### Ten named fixes

1. llms.txt - ArN 0.9.8 engines discovery (Warrant / Tollkeeper / Memory / AgentHQ)
2. hq.html - free in-OS HQ room vs paid `/hq` honesty + Open ArN CTA
3. persist.html - memory engine under ArN + Open ArN CTA (shop stays)
4. products.html - once-per-address + pulsar $490 + chrome.js
5. products.html - AgentHQ card + engines strip + Warrant/Tollkeeper engine labels
6. index.html - Warrant slide engine framing + engines line in prices
7. pricing.html - engines-under-ArN note + Warrant/HQ engine copy
8. rider.html - compact CTAs (mobile) + engines sentence
9. chrome.js - ArN OS first; PERsiST->PSI; Tollkeeper in Agents footer; `?v=55`
10. index.html - carousel slide 9 TEACHAiD -> AgentHQ

## Passes applied

1. **llms.txt:** step 6c + Discovery AgentHQ dual surface; Warrant/Tollkeeper as ArN engines; no invented prices.
2. **hq.html:** kicker "ArN engine"; free in-OS room vs $29.99 hosted; Open ArN CTA.
3. **persist.html:** engines-under-ArN memory note; Open ArN CTA; Meter shop unchanged.
4. **products.html:** PCC "once per address"; Pro year $250; pulsar closed embed $490 + link; chrome.js?v=55.
5. **products.html:** engines strip; AgentHQ card; Warrant/Tollkeeper | ArN engine kickers.
6. **index.html:** Warrant slide engine + ArN CTA; prices strip engines line.
7. **pricing.html:** engines note under token packs; Warrant/AgentHQ summaries mention ArN.
8. **rider.html:** engines note; CTA row cut to 5 primary + "More" links (mobile).
9. **chrome.js:** MORE order ArN OS -> AgentHQ -> Rider -> Warrant -> Tollkeeper -> PSI; footer Agents adds Tollkeeper, PSI label; cache `?v=55` on touched pages.
10. **index.html:** slide 9 AgentHQ (paid vs free room); tabs updated.

## Verify (local seals)

- File seals on branch `betterment/x10-site-098`.
- Grep: "Engines under ArN" on home, products, pricing, rider, persist, hq, llms.txt.
- Chrome pins on touched HTML: `chrome.js?v=55` / `chrome.css?v=55`.

## Residual

- **Live look needs Fly** deploy of `docs/site` to `spl-slidphilabs` + hard-refresh. Branch-only chrome stays invisible on www until then (same class of gap as BETTERMENT-SITE-DESIGN-1 / `?v=54`).
- TEACHAiD remains linked from chrome MORE / products TeachAid card; removed only from home carousel.
- Nested/sub pages still pin older `chrome.js?v=51` - out of this x10 scope.
- ArN healthz engine flags / live 0.9.8-os claim belong on spl-arn llms; lab file points there without inventing live flags.

## Commit

See git log on `betterment/x10-site-098`.
