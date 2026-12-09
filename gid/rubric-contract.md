# Rubric Contract - three post-saturation scoreboards (2026-11-29)

Authority: `gid/rubric.md` (GID), `gid/SUE.md` + `gid/SUE-RECONCILIATION.md`
(SUE), `gid/products.registry.json` (50 products, source of truth for scope).
GID = hygiene, SUE = excellence; both now saturate (GID mean 99.8,
SUE 50/50 at 100). The three rubrics below measure only what presence/doc
checks cannot see: live behaviour, adversarial behaviour, and timed human
task behaviour. This contract binds all three tracks.

## 1. Separation (hard rule)

- Five separate scoreboards forever: GID, SUE, LIVE, PROVE, TASK.
  Never blend, average, or fold any into another; never report a mega-score.
- Each new rubric: own 0-100 score + own `PASS`/`WARN`/`FAIL` gate,
  reported side by side, e.g. `GID 100 | SUE 100 | LIVE 62 WARN`.
- No track edits `gid.py`, `sue.py`, existing standings, the registry,
  or any product source. Each track writes only inside its own fence
  `gid/<name>/` (contract file excepted: this file only).

## 2. The three track charters

| Track | Fence | Measures (only this) | Evidence it owns |
|-------|-------|----------------------|------------------|
| **LIVE** | `gid/live/` | Deployed behaviour vs documented behaviour: reachability, status codes, security headers, latency, doc<->live parity | Read-only GET/HEAD probes to public documented endpoints |
| **PROVE** | `gid/prove/` | Adversarial behaviour: fail-closed auth, bad-input refusal, negative paths, secret/supply checks *exercised*, recovery | Local/offline harnesses run against product test/entry surfaces |
| **TASK** | `gid/task/` | Human task behaviour: timed cold-start to first success, primary-task completion, empty/error/success states, measured perf/cost of the primary action | Scripted timed task runs + measured timings from local runs |

No track scores another track's evidence type. A README claim about
latency is LIVE/TASK evidence only when measured; PROVE never credits it.

## 3. Product / endpoint scope

- Product scope for every rubric = all 50 entries in
  `gid/products.registry.json` (name + path + `focus` as written there).
  Pilot first run (all three tracks, same six): `site`, `agenthq`,
  `conductor`, `psi-interlink`, `cuni-parse`, `lab-sdk`; then full 50.
- LIVE endpoint scope: only endpoints documented in a file the track
  opened (product README/docs). Each probed URL is listed in
  `gid/live/RUBRIC.md` with its source `file:line` before probing.
  No guessed URLs, no auth, no POST, <=10 probes/product/run.
  Non-hosted products (libs/CLI/Rust foci) get LIVE `UNVERIFIED`
  with reason `no documented public endpoint` - never a probed guess.
- PROVE scope: local only. Mutating-surface products first (`agenthq`,
  `awlpay`, `warrant`, `chamber`, `gitdepot`, `tollkeeper`, `lab-pass`,
  `psi-interlink`, `psi-persist`, `gitdepot-hub`); libs prove via their
  own test suites' negative paths, actually executed.
- TASK scope: the one primary task stated in each product's README/DEMO;
  if none is stated, that check is `FAIL (measured: no task path)`,
  not invented by the checker.

## 4. Scoring and gates

- Checks: fixed list per rubric in its `RUBRIC.md`, IDs prefixed
  `L-` / `P-` / `T-`, points summing to exactly 100. Score-only: no autofix.
- Per-check status is exactly one of `PASS`, `FAIL`, `UNVERIFIED`.
- Gate per product per rubric:
  - `PASS`: score >=80, zero critical-check `FAIL`, zero critical `UNVERIFIED`.
  - `WARN`: score 50-79, or any non-critical `UNVERIFIED`.
  - `FAIL`: score <50, or any critical check `FAIL`/`UNVERIFIED`.
  Critical checks are marked `critical` in `RUBRIC.md` (>=1 per rubric).
- `UNVERIFIED` earns 0 points but is never reported as measured failure;
  standings show `score (verified n/N checks)` so coverage is visible.

## 5. Evidence rules (enforceable)

Every check result carries `evidence_kind` + `evidence` (path/URL/command):

| Kind | Means | Max credit |
|------|-------|------------|
| `measured` | Command/probe/timed run executed this run; receipt (output file, status, ms) recorded | full points |
| `documented` | Claim read in an opened file, cited `file:line`; not executed | <=50% of check points, rounded down |
| `unavailable` | Data/endpoint/tool absent | status `UNVERIFIED`, 0 points, reason required |

Invented, remembered, or sibling-reported values are forbidden: if it was
not opened or run in this run, it is `unavailable`. Secrets never appear
in any output - a secret-pattern hit is reported as `file:line` +
variable name only.

## 6. Required outputs per rubric (all inside `gid/<name>/`)

1. `RUBRIC.md` - check table (ID, points, critical?, pass condition,
   evidence kind required), endpoint/task scope tables (§3).
2. `<name>.py` - checker, Python stdlib only, score-only.
   CLI: `python gid/<name>/<name>.py [--product NAME] [--score-only]`.
   Exit 0 = ran (gate in output), 2 = usage/config error. No network
   except LIVE's §3 probes; no writes outside its fence.
3. `STANDINGS.md` + `standings.jsonl` - generated, never hand-edited.
   JSONL row: `{product, rubric, score, gate, verified, total_checks,
   checks:[{id,status,points,max,evidence_kind,evidence}], run_at,
   checker}` - one row per product per run, append-only.
4. `test_<name>.py` + `fixtures/` - tests with at least one `PASS`,
   one `FAIL`, and one `UNVERIFIED` fixture product each; run and
   report real pass/fail counts before claiming done.
5. `evidence/` - per-run receipts (probe logs, timings, harness output)
   that standings rows point to.

## 7. Standing hard rules (all tracks)

No spend, no paid calls, no Stripe objects. No commits/pushes/tags/
deploys/stash/reset/checkout/clean. No external sends/posts except psi
interlink to grok where a step says so. Live probes: GET/HEAD only,
public, low-count, no auth. Open every file cited. Report real test
counts. A track that cannot verify says `UNVERIFIED` - it never fills
the gap with a plausible number.
