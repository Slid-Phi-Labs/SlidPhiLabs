# Conductor - Demo That Sells (cycles 021-030)

Tightened live demo grounded in code opened 2026-11-28: `conductor/DEMO.md`,
`src/index.ts`, `src/tasks.ts`, `src/review.ts`, `src/cuni.ts`, `public/app.js`,
`public/index.html`, `scripts/seed-demo.mjs`, `scripts/cuni-local.mjs`,
`examples/fee.cuni`, `tests/platform.test.mjs`, `tests/tasks.test.mjs`.
Gate run: `cd C:\Users\ptasz\conductor; npm test` -> **52 pass / 0 fail** (423 ms).
This pack tightens the existing 5-minute `DEMO.md`; it does not replace it and
edits no product code.

## Files

| File | Use |
|---|---|
| `01-demo-script-3min.md` | Full live demo: shot list, exact words, exact clicks, expected screen |
| `02-demo-script-60s.md` | 60-second cut for intros / async clips |
| `03-demo-checklist.md` | Clickable pre-flight, vars, seed, failure -> honest fallback line |
| `04-objection-handling.md` | Copilot/Devin, "just a dashboard?", liability - code-grounded answers |
| `05-demo-data-spec.md` | Exact seed tasks/intents/APIs for approve, secret-refuse, 402, EXACT, evidence |
| `CYCLE_LOG.md` | One line per cycle 021-030 |

## Truth table - read before presenting

| Beat | Status today | Evidence |
|---|---|---|
| Intent -> task workspace (`open`, `agent/t-...`) | **LIVE in panel** | `POST /api/intent`; `public/app.js` Dispatch handler |
| Agent push in demo | **SIMULATED - say so** | `POST /api/demo/push/:id` (`DEMO_ENABLED`); no live agent runs in the local demo |
| Heuristic review + secret `block` | **LIVE** | `src/review.ts` `SECRET_PATTERNS`; `tasks.test.mjs` secret test |
| Approve clean -> `merged` + mergeCommit | **LIVE in panel** | `Approve & merge -> main`; `tasks.ts approve()` |
| Approve blocked/open -> 409, no merge | **LIVE (alert in panel)** | `tasks.ts` fail-closed checks; 3 tests |
| Reject -> `rejected`, main untouched | **LIVE in panel** | `Reject`; `tasks.test.mjs` |
| CuNi EXACT (py+js, `0.5 / 0.0499 / 12.5`) | **LIVE as seeded artifact** | `public/demo/cuni-example.json` `verdict.status=EXACT`, seats `[py,js]` |
| Spend cap 402 REFUSE (>4 seats default) | **LIVE via API only - REQUIRES-BUILD for a panel button** | `POST /api/cuni/emit`; `platform.test.mjs` 402 test. No emit form exists in `public/` |
| Evidence / receipts view | **LIVE read-only tabs** | Platform tab (`/api/receipts`), Evidence tab (`/api/evidence/packs`) |
| Evidence **export/download** | **REQUIRES-BUILD** | No export route or download button in `src/index.ts` / `public/app.js`; JSON APIs only (see spec sec5) |
| Voice input | **REQUIRES-BUILD (stretch)** | Voice button only shows an alert (`app.js`); never click it live expecting STT |
| LLM review summary | **REQUIRES-BUILD (binding)** | `review.ts` hook; `llmSummary=null` without an AI binding. Script says "heuristic" |
| "144 languages" on stage | **DO NOT SCRIPT** | `DEMO.md` claims 144; this demo proves **2 seats (py, js)** only. Say "two seats, byte-identical" |
| Cloudflare Artifacts / KV persistence | **NOT in local demo** | `wrangler.toml` bindings commented out; local run uses `MemoryStore` - restart/reload wipes tasks |

Rule: anything marked REQUIRES-BUILD is spoken as roadmap, never clicked as if it exists.
No customers, revenue, benchmarks, or deployment claims are made in this pack.
