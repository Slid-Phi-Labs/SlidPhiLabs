# Cycle log - Positioning track (1-50 product loop, cycles 001-010)

Fence: only new files in this folder. No conductor edits, no spend, no sends.
Gate per cycle: source opened / command run / consistency checked.

| id | artifact | evidence | result |
|---|---|---|---|
| 001 | 001-buyer.md | Psi boot (identity/goals/env-model/obs tail 15); README, tasks.ts, review.ts, arn.ts read | PASS - buyer tied to intent/decision code; no customer claims |
| 002 | 002-jtbd.md | tasks.ts lifecycle + approve() 409 guards; review.ts; cuni.ts | PASS - job map rows each name a function |
| 003 | 003-pitch.md | README tagline + panel header; pitch re-checked vs 001-002 code | PASS - 1 recommended + 2 alternatives; 4 banned lines named |
| 004 | 004-category.md | platform.ts header contract; package.json (no model deps); panel tabs=7 (command) | PASS - control/governance above generation+runtime, not a model |
| 005 | 005-vs-generation.md | Official pages fetched 200: Copilot docs, Cognition Devin, Cursor help | PASS - layer difference only; no benchmark/quality/price claims |
| 006 | 006-vs-agents-sdk.md | Cloudflare Agents docs fetched 200; grep: no `agents` dep in package.json | PASS - compose-not-substitute; "not built on SDK" stated |
| 007 | 007-anti-positioning.md | arn.ts K-05 lag, AUTH_REQUIRED default, review LLM hook, voice=stretch | PASS - 9 explicit do-not-buy cases, each code-tied |
| 008 | 008-proof-stack.md | arn.ts seats/scopes, index.ts 402 cap, review blocks, cuni EXACT/REFUSE, platform receipts | PASS - every layer carries its limit; demo order added |
| 009 | positioning.md | Consolidation of 001-008; counts command: 6 surfaces, 9 src files, 4 test files, 63 test/it grep hits | PASS - npm test NOT run (shared checkout) and labelled as such |
| 010 | messages.md | Headline/subhead/3 bullets each truth-checked line-by-line vs code above | PASS - CTA limited to local run + Apache-2.0; banned list explicit |

Counts gate (run after writing): 11 files expected in this folder
(001-008, positioning.md, messages.md, cycle-log.md); verify with
`Get-ChildItem` and a self-search for banned affirmative claims
(revenue/customer/benchmark/deployed) before calling the track done.
