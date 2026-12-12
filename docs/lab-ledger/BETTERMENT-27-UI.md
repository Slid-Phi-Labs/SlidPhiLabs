# Agent-Rider-Network + site betterment loop x27

Started: 2026-12-02  
Sealed: 2026-12-02  
Scope: ArN UI (human + agentic) + Slid Phi Labs public site token/price honesty  
Branches: `betterment/x27-ui` (ArN) | `betterment/x27-site` (site worktree)  
Prior: BETTERMENT-40 (ArN), site token deploy PR #166 / Fly image `deployment-01M8VXETCS336YE0M9PGHPYC8R`  
Gates: **no git push, no Fly, no Stripe** without Corey go

## Pass 0 scores

| Surface | Score |
|--------|------:|
| ArN human UI | 64 |
| ArN agentic discovery | 61 |
| Site human walk | 72 |
| Site agent walk | 74 |
| Site combined | 73 |

## Passes 1-16 (ArN) - DONE

Branch `betterment/x27-ui` commit `a084e1e`.

1. Discovery version headers -> `0.9.6-os` (AGENTS.md, agents.txt, ai.txt, humans.txt, llms.txt Protocol surface)
2. PRODUCT.md hero live OS -> `0.9.6-os`
3. agents.txt MCP + `arn_meter_scoreboard` / `arn_meter_avoid`
4. Auth autocomplete split (register `new-password` / login `current-password`)
5. Post-step coach sentence + toast
6. `aria-live` shell toast near titlebar
7. Editor tabs `aria-selected` / `role="tabpanel"`
8. Connect agent card (MCP / OAuth / A2A / AG-UI + copy)
9. Gateway chat transcript + Raw toggle
10. Mobile Explorer titlebar toggle + Esc closes overlays
11. Team members show display name/email + role
12. MandateChain grants mini-panel
13. Empty states with Set up desk / Start session CTAs
14. Skip-to-main link
15. `prefers-reduced-motion`
16. Auth starter-token hint + Pay SKU dual tokens for Team seats

Tests: `pytest tests/test_arn_os.py` 5 passed; `node --check app/ui/app.js` ok.

## Passes 17-27 (site) - DONE

Worktree `%TEMP%\spl-token-deploy-wt` branch `betterment/x27-site`.

17. lab-pass.html -> 89,900 tokens ($899) / parts $1,190  
18. persist.html PSI Org 19,900 ($199); Meter year 79,000 ($790)  
19. pricing.html PSI Org dual  
20. llms.txt strip BOM junk  
21. agents.txt psi-meter 79/790 + PERsiST on sale  
22. api/agent.js updated 2026-12-02 + suite $0.25/GB + token_note  
23. wiki/lab-pass.html -> $899 / $1,190  
24. agents.json lab-pass 899 + tokens 89900  
25. rider.html + index.html dual-display seats  
26. Sweep $495 Lab Pass leftovers across access/box/license/drverified/pricing-data/metadata/llms-full/licensing/COMMERCIAL-LICENSE  
27. ai.txt PCC Pro $250/yr dual (fix $790 typo)

Commits: `b3d3d33e` | `abb3aa73` | `cb0566a1` | `a7a536f1`  
`price-sweep.test.mjs` **24/24**.

## Not in this loop

- Push / Fly for ArN or site (gated)
- AG-UI live SSE subscribe in the shell (deferred; doors documented in Connect card)
- Bottom panel multi-tabs / HITL card redesign (P2 deferred)
- `api/access-verify.js` Lab Pass cents still 49500 (payment path; out of UI backlog)

## Next

Owner go to push `betterment/x27-ui` -> PR -> Fly `spl-arn`, and push/merge `betterment/x27-site` (or fold into PR #166) -> Fly `spl-slidphilabs`.
