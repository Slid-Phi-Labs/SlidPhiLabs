# E2E - end-to-end journey scoreboard (separate, never blended)

Authority: [rubric-contract.md](/C:/Users/ptasz/SlidPhiLabs/gid/rubric-contract.md)
sec1 separation, sec4 gates, sec5 evidence, sec7 hard rules. E2E is a sixth
separate scoreboard beside GID, SUE, LIVE, PROVE, TASK. It is never
averaged into any of them and never reported as a mega-score.

E2E measures only what the saturated GID (mean 99.8) and SUE (50/50 at
100) presence/doc scoreboards cannot see: whether a whole public journey,
run through its real entry surface, produces its expected observable
outcome in this run. Every journey below is written as
`public input -> expected observable outcome -> causal evidence`.
A journey with no executed evidence this run is `UNVERIFIED`, never a
plausible number.

## Scoring (contract sec4, adapted to journeys)

- Runnable journeys `E-1`..`E-6` sum to exactly 100 points.
- Per-journey status is exactly one of `PASS`, `FAIL`, `UNVERIFIED`.
- Evidence kinds (contract §5): `measured` = suite/harness executed this
  run with a receipt in `evidence/` (full points on PASS); `documented`
  (≤50%, rounded down) is not used by E2E - a journey is either run or
  `UNVERIFIED`; `unavailable` = tool/path/timeout absent, 0 points,
  reason recorded.
- Gate: `PASS` = score ≥80, zero critical `FAIL`, zero critical
  `UNVERIFIED`; `WARN` = 50-79 or any non-critical `UNVERIFIED`;
  `FAIL` = <50 or any critical `FAIL`/`UNVERIFIED`.
- Standings show `score (verified n/N journeys)`. Blocked journeys are
 excluded from `N` and from scoring; they are listed, not run.

## Runnable journey catalog

| ID | Pts | Critical | Journey (public input -> expected observable outcome) | Causal evidence |
|----|-----|----------|--------------------------------------------------------|-----------------|
| E-1 | 20 | yes | `npm test` in `conductor/` (README "Run locally": `npm test` = typecheck + tests) -> exit 0, node:test summary with 0 failures across logic/tasks/worker/platform suites | subprocess exit code + duration + output tail in `evidence/E-1.txt`; suite entry `conductor/package.json` scripts.test |
| E-2 | 15 | yes | `python -m pytest tests/test_cuni_protocol.py` in `Agent-Rider-Network/` -> all 37 ArN protocol actions emit to a real `CrewTrail` and `verify_trail` reports every line ok; missing-field and float inputs are refused/coerced as specified | pytest exit + summary in `evidence/E-2.txt`; modules `cuni_protocol.py:66` `build_action`, `cuni_protocol.py:92` `emit_to_trail` |
| E-3 | 15 | no | `python -m pytest evidence/test_evidence_pack.py evidence/test_gap_controls.py` in `Agent-Rider-Network/` -> a 3-envelope trail + warrant chain exports to a pack that verifies ok, a 1-byte tamper fails verification, and every EVIDENCED/PARTIAL control-map row cites an artifact that exists | pytest exit + summary in `evidence/E-3.txt` |
| E-4 | 15 | no | `node --test docs/site/api/hq.test.mjs docs/site/api/hq-coord.test.mjs` in SlidPhiLabs -> AgentHQ handler journeys pass with mock req/res (create validation, unknown-HQ 404, auth gating, session reuse, settings round-trip; no network, temp AUTH_DIR only) | node exit + summary in `evidence/E-4.txt`; header contract `hq.test.mjs:1` |
| E-5 | 15 | no | `python -m pytest test_interlink.py test_cards_evidence.py` in `psi/interlink/` -> ring/charter/envelope/bus journeys pass: founder bootstrap, charter admission gate, sealed envelope open, presence, routed reply - fail-closed on bad MAC/signature/unadmitted send | pytest exit + summary in `evidence/E-5.txt`; imports `test_interlink.py:11` |
| E-6 | 20 | yes | Synthetic offline ArN journey (no network, temp dir only): emit 8 real protocol actions (run.started, hire.posted, hire.claimed, x402.terms, gate.decision, hire.submitted, hire.approved, run.finished) via `cuni_protocol.emit_to_trail` into a real `CrewTrail` -> `receipts.verify_trail` reports 8/8 ok; then tamper exactly one line -> verify reports that line not ok | `evidence/E-6.json` (counts, tampered line number, per-line ok flags); verifier `accountable-crew/receipts/receipts.py:206` `verify_trail` |

Fixed list only: the harness runs exactly these journeys, in this order,
with per-journey timeouts (default 600s, `--timeout` to change). Running
a suite may write only its normal ignored build/test outputs (e.g.
`conductor/dist/` from `tsc`, `.pytest_cache/`); the harness never edits
suite sources and writes only inside `gid/e2e/`.

## BLOCKED-BY-GATE journeys (catalogued, never run by this harness)

These are real end-to-end journeys whose execution would spend money,
create Stripe/payment objects, deploy, or send externally. Under the
hard rules (no spend, no paid calls, no Stripe objects, no deploys, no
external sends except a step that explicitly says so) they are marked
`BLOCKED-BY-GATE` instead of being run, faked, or scored.

| ID | Journey (public input -> expected observable outcome) | Blocking gate |
|----|--------------------------------------------------------|---------------|
| E-B1 | Conductor live: `wrangler dev`/`deploy`, dispatch a real intent, approve into main on Cloudflare Artifacts (README "Deploy", `conductor/README.md:76`) | deploy + live Cloudflare account action |
| E-B2 | ArN live paid hire: post -> claim -> x402 payment -> escrow release with real funds / real rider server | spend / paid call / external service |
| E-B3 | AgentHQ live checkout: create an HQ through Stripe Checkout (`buildHqCheckoutParams`, `lookupHqPriceId` in `hq.js`) and observe a paid session | Stripe object creation + spend |
| E-B4 | psi-interlink live send to grok: `python -m interlink send --to grok` and await a routed model reply | external send; only a step that explicitly says so may run it |
| E-B5 | Any live x402 / lab-store paid call (e.g. Conductor `POST /api/cuni/emit` against `CUNI_SERVICE_URL`, LABSTORE harness POST) | spend / paid call / POST to a live endpoint |

Unblocking any E-B journey requires an explicit operator gate naming
that journey; the harness has no flag that runs them.

## Outputs (all inside `gid/e2e/`)

1. `E2E.md` - this catalog.
2. `e2e.py` - stdlib-only harness. CLI:
   `python gid/e2e/e2e.py [--journey E-1] [--score-only] [--timeout SECS] [--no-write]`.
   Exit 0 = ran (gate is in the output), 2 = usage/config error.
3. `E2E-STANDINGS.md` + `e2e-standings.jsonl` - generated by `e2e.py`,
   never hand-edited. JSONL row: `{product, rubric, score, gate,
   verified, total_checks, checks:[{id,status,points,max,evidence_kind,
   evidence,duration_ms}], blocked:[ids], run_at, checker}` - one row
   per run, append-only.
4. `test_e2e.py` + `fixtures/` - harness unit tests with fake runners
   (no network, no real suites): at least one PASS, one FAIL, and one
   UNVERIFIED case, plus gate and tamper-helper coverage.
5. `evidence/` - per-journey receipts (exit code, duration_ms, output
   tail) that standings rows point to. Secrets are never written:
   output tails are redacted for common secret patterns before saving.
