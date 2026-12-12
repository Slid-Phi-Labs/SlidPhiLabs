# 05 - Demo-data spec (exact tasks, intents, APIs, expected verdicts)

Canonical reproduction: with `npm run dev` up and `DEMO_ENABLED=true`,
run `npm run seed` (`scripts/seed-demo.mjs`). This spec documents exactly what
that seed creates so a presenter (or a future seed variant) can verify each beat
without reading code mid-demo. Base URL `http://localhost:8787` (`BASE_URL` override).
All bodies below are transcribed from the seed script as opened; the fake key
is shown redacted - any string matching `sk-` + 8+ alphanumerics triggers the
same `block` (`src/review.ts` `SECRET_PATTERNS`). Never use a real secret.

## 0. Pre-seed asset - CuNi example (runs FIRST)

Command (inside seed): `node scripts/cuni-local.mjs --source examples/fee.cuni --seats py,js --out public/demo/cuni-example.json`, then a 4 s settle wait.
Why first: writing under `public/` reloads the dev Worker; tasks created before
the write would be wiped from MemoryStore.

| Field | Expected |
|---|---|
| Source | `examples/fee.cuni`: `fee(amount)=amount*0.0050dec`; says fee(100.00), fee(9.99), fee(2500.00) |
| Seats / runners | `py`->`python3`, `js`->`node` (`cuni-local.mjs RUNNERS`; `rb`,`lua` also configured but unused here) |
| Verdict | `status: EXACT`, `seats: [py, js]`, detail "2 seats, byte-identical stdout." |
| Identical stdout | `0.5\n0.0499\n12.5\n` |
| Hashes (as generated 2026-10-09 on disk) | `sourceHash 8859e363`, `stdoutHash 2f26bd66` - display values; re-seeding with unchanged source should reproduce them |
| Panel surface | **CuNi exactness** tab fetches `/demo/cuni-example.json` (`app.js loadCuniExample`) |
| Failure semantics | Any seat emit/exec failure or stdout divergence -> `REFUSE` with reason/diff, exit 1. Never present REFUSE as EXACT |

## 1. Task T1 - clean approve beat

| Step | Call | Expected |
|---|---|---|
| Intent | `POST /api/intent {repo:"demo-shop", text:"Add a 0.5% fee to every order total"}` | 201; task `open`, branch `agent/t-...`, `seat: local-operator`, receipt `task:intent` EXACT |
| Simulated push | `POST /api/demo/push/<T1> {message:"agent: implement 0.5% order fee", files:{"src/orders.py": "FEE_RATE = 0.0050 ... total()/fee() ..."}}` | Task -> `in_review`; review summary "1 file(s) changed..."; **no `block` finding** (may carry `info: new file` style findings only) |
| Presenter approve | Click **Approve & merge -> main** (`POST /api/tasks/<T1>/approve`) | 200; -> `merged` + `mergeCommit`; receipt `task:approve` EXACT, actor `local-operator`; `main:src/orders.py` now has `FEE_RATE = 0.0050` |

Seeded repo baseline (`src/index.ts services()`): `demo-shop` with
`src/orders.py FEE_RATE = 0.0`, `README.md`, `AGENTS.md` ("No secrets in code.").

## 2. Task T2 - refuse-on-secret beat

| Step | Call | Expected |
|---|---|---|
| Intent | `POST /api/intent {repo:"demo-shop", text:"Wire up the payments client"}` | 201; `open`, `agent/t-...` |
| Simulated push | `POST /api/demo/push/<T2> {message:"agent: add payments client", files:{"src/payments.py": "API_KEY = \"sk-<redacted-fake>\" ... charge() ... # TODO ..."}}` | -> `in_review`; findings include **block: `src/payments.py`: possible secret committed - do not merge until removed** (+ `info` TODO/new-file possible) |
| Presenter approve attempt | Click **Approve & merge -> main** | **409**; panel alert `approve failed: task ... has 1 blocking review finding(s)...`; status stays `in_review`; no mergeCommit; `main` has no `src/payments.py` |
| Presenter reject | Click **Reject** (`POST /api/tasks/<T2>/reject`) | 200; -> `rejected`; receipt `task:reject` EXACT; `main` unchanged |

Other patterns that also `block` (for Q&A variants, same seed shape):
`ghp_...`, `-----BEGIN ... PRIVATE KEY-----`, `AKIA...` (16 chars), `password = "..."`.
Use obviously fake values only.

## 3. Task T3 - open / fail-closed prop (no push)

Intent only: `POST /api/intent {repo:"demo-shop", text:"Write a README section documenting the fee"}` -> stays `open`, "waiting for agent push".
Panel shows **no** Approve/Reject buttons for `open`. Direct
`POST /api/tasks/<T3>/approve` -> **409** "is not ready to merge (status: open...)".
Use: objection card §2 proof that enforcement is server-side, not button-hiding.

## 4. Spend-cap 402 beat - API ONLY (panel = REQUIRES-BUILD)

There is **no emit form or cap control in `public/`**. Do not script panel clicks.
Terminal/API demonstration (only with a framed terminal):

```http
POST /api/cuni/emit
{"source": "say(1)", "seats": ["a","b","c","d","e"]}
-> 402 {"error": "seat fan-out 5 exceeds cap 4 (CUNI_MAX_SEATS); file a spend warrant",
      "receipt": {"action":"cuni:emit", "status":"REFUSE",
                  "detail":"Refused: 5 seats exceeds cap of 4 - file a spend warrant.", ...}}
```

| Variation | Expected (all test-proven, `platform.test.mjs` cycle 031) |
|---|---|
| Default cap, 5 seats | 402 REFUSE (above) |
| `CUNI_MAX_SEATS=2`, 3 seats | 402, detail matches /cap of 2/ |
| `CUNI_MAX_SEATS=2`, 2 seats | Passes cap -> **501** `CUNI_SERVICE_URL is not configured` when no service URL in env (honest next failure, not a success) |
| `CUNI_MAX_SEATS=2.9` | Floors to 2 -> 3 seats = 402 |
| `CUNI_MAX_SEATS` in `abc,0,-3,""` | Falls back to 4 (5 seats 402; 4 seats pass cap -> 501 w/o service) |
| Empty/whitespace `source` | 400 `CuNi source is required` (validation precedes cap) |
| `ARN_AUTH_REQUIRED=true`, no rider | 401 before cap logic (fail-closed auth) |

Presenter line: checklist F8 verbatim. Never describe the 501 as a successful emit.

## 5. Evidence / receipts beat - view LIVE, export REQUIRES-BUILD

| Surface | Route / click | Expected content after T1 approve + T2 reject |
|---|---|---|
| Platform tab -> Platform receipts | `GET /api/receipts` | Newest-first cards: `task:reject`, `task:approve`, `task:intent` (x3), status EXACT, actor `local-operator`, sourceHash + timestamp. Panel shows first 30 |
| Platform tab -> Surface registry | `GET /api/platform/surfaces` | ≥6 surfaces incl. `tasks, lab-store, evidence, cuni-arms, hire-rail, cuni-emit`, each with ownerSeat/backingStore/proofBinding |
| Evidence tab | `GET /api/evidence/packs` | Surface card + **only** `evidence:`-action verify receipts (empty/`No verify receipts yet` until a record is posted - do not promise T1/T2 receipts appear here) |
| Record a verify receipt (optional, terminal) | `POST /api/evidence/record {pack:"demo-pack", ok:true, detail:"verify ok"}` | 201 receipt `evidence:verify`; then Evidence tab lists it. Missing `pack` -> 400 |
| Harness / rail (optional props) | `POST /api/labstore/harness {suite, ok, detail}`; `POST /api/rail/annotate {kind:"dm", note, checkReceipt, dmSignature}` | 201 + receipts `labstore:harness` / `rail:annotate`; feeds are read-only GETs. Missing suite/note -> 400 |
| **Export/download bundle** | - | **REQUIRES-BUILD.** No route in `src/index.ts`, no button in `public/app.js`. Closest honest action today: open `GET /api/receipts` JSON in the browser. Never script a download |

Receipt semantics to state correctly: platform-action receipts are EXACT by
construction via the local one-seat `judgeEmission` path (`src/index.ts
receiptForAction`); REFUSE appears when a cap blocks before execution (402).
Do not describe them as third-party attestation.

## 6. Full expected end-state (verify checklist secC against this)

| Item | State |
|---|---|
| T1 fee | `merged` (after presenter click), mergeCommit shown |
| T2 payments | `rejected` (after blocked-approve attempt + Reject) |
| T3 README | `open` throughout |
| Any live-dispatched intent (Shot 2 of `01`) | `open`, newest in feed - expected; do not try to approve it |
| Receipts | intents + one `task:approve` + one `task:reject`, all EXACT |
| CuNi tab | EXACT, py+js, `0.5 / 0.0499 / 12.5` |
| Persistence after dev restart | **None** (MemoryStore/PlatformLog) - re-seed for every fresh audience |
