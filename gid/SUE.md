# GID-SUE v2 - Superior | Secure | Efficient | Usable

**Status:** score-only wired (2026-11-29). Runner: `python gid/sue.py`. Outputs: `SUE-STANDINGS.md`, `sue-standings.jsonl`. Does not change `gid.py`.  
**Relation to GID:** GID (20x5) stays the **hygiene / shippability** gate. GID-SUE is a **separate** 1-100 scoreboard. A product can be GID 100 and GID-SUE 40.

## Why this exists

Lab standings hit mean ~99.8 with almost every product at 100. That means the current rubric is **saturated**, not that PSI, AgentHQ, Conductor, etc. are finished.

Current GID honestly measures:

| Dimension | What a pass really means |
|-----------|--------------------------|
| Functionality | Manifest + sources + tests wired + some surface file exists |
| Reliability | Tests exist, run green, few skips, some negative-path *words* in tests |
| Security | LICENSE + no obvious secret literals + lockfile + no `http://` deps |
| Docs | README / NOTICE / CHANGELOG / usage heading length |
| Ops | Version / no TODO tokens / no build junk |

It does **not** measure threat resistance, live auth, perf budgets, human task success, or "would an enterprise security team accept this."

## Design principles

1. **Two scores, never blended into one vanity 100.** Report `GID` and `SUE` side by side.
2. **Evidence required.** Each SUE check cites an artifact path, command output, or URL - no vibe scoring.
3. **Fail closed.** Missing evidence = 0 for that check (not "blocked 3/5" except documented toolchain cases).
4. **Product-class aware.** Same checks, different *evidence shapes* for lib / API / site / agent mesh.
5. **No spend / no deploy required to score.** Live prove uses local or already-running endpoints; paid E2E stays operator-gated and scored as "prove path documented + dry-run green," not "charged customer."

## Score shape

- **4 pillars x 5 checks x 5 pts = 100** (same arithmetic familiarity as GID).
- Pillars: **Secure (25) | Usable (25) | Efficient (25) | Superior (25)**.
  - "Superior" = product-quality bar beyond hygiene: correctness contracts, observability, recovery, ownership clarity.

---

## Secure (25)

| ID | Check | Pass when (evidence) |
|----|-------|----------------------|
| S-THREAT-01 | Threat notes | `SECURITY.md` or `docs/threats.md` names >=3 concrete threats + mitigations for *this* product (>=400 chars, product name or path cited). |
| S-AUTH-01 | Auth / gate path | Mutating surfaces document fail-closed auth (rider/warrant/session/key). Grep finds enforce/reject on missing creds in entry sources *or* explicit "local-anon seat" + `ARN_AUTH_REQUIRED` style flag. |
| S-SECRET-01 | Secret handling | No secrets in repo; config loads from env/vault; test fixtures use dummies. Extends G-SEC-02 with: CI or script that fails on high-entropy literals in non-test paths. |
| S-SUPPLY-01 | Supply chain | Lockfile committed (libs may defer with written OWNER note); Dependabot/renovate *or* dated `docs/deps-audit.md` < 90 days. |
| S-PROVE-01 | Security prove | One offline or local prove: e.g. interlink doctor JSON ok; AgentHQ create-without-key fails closed test; card/evidence verify selftest PASS. Command + last run log path recorded in `evidence/sue/<product>/secure.md`. |

## Usable (25)

| ID | Check | Pass when (evidence) |
|----|-------|----------------------|
| U-TASK-01 | Primary task path | README or `/hq`/`DEMO` states the **one** primary user task in <=3 steps a stranger can follow. |
| U-EMPTY-01 | Empty / error states | UI or CLI documents empty, error, and success copy (screenshots or golden strings in tests). |
| U-A11Y-01 | Baseline a11y (UI) / help (CLI) | UI: labels on controls + keyboard path noted, or axe/pa11y script. CLI: `--help` exits 0 and names subcommands. Libs: public API typed or docstrings on entry exports. |
| U-DISC-01 | Discoverability | Linked from site catalog / `llms.txt` / `.well-known` / package README "See also" - at least one inbound discovery pointer. |
| U-TIME-01 | Time-to-first-success | Documented cold-start <=15 minutes with measured or scripted dry-run (`scripts/ttf-*.md` or test). |

## Efficient (25)

| ID | Check | Pass when (evidence) |
|----|-------|----------------------|
| E-BUDGET-01 | Perf budget written | `PERF.md` or section with latency/cost/size budget for the hot path. |
| E-HOT-01 | Hot path measured | One benchmark or timed test for the hot path (p50 or mean logged). |
| E-COST-01 | Cost model | Pricing or compute cost of the primary action stated (seat, GPU-h, token, GB) - matches price book when sold. |
| E-IDLE-01 | Idle / waste | No always-on paid dependency required for default tests; optional live prove behind env flags (no skipped-test debt - gate asserts). |
| E-SIZE-01 | Ship size / deps | Dependency count or bundle note; unjustified huge deps listed as OPEN with owner. |

## Superior (25) - quality beyond hygiene

| ID | Check | Pass when (evidence) |
|----|-------|----------------------|
| Q-CONTRACT-01 | Correctness contract | Explicit EXACT/REFUSE, schema, or invariant tests (more than word-match NEG). |
| Q-OBS-01 | Observability | Structured logs or receipts for success *and* refuse; correlation id or receipt id in API/mesh. |
| Q-RECOVER-01 | Recovery | Documented restart/drain/rollback (e.g. interlink peek vs recv rules; HQ 409 reuse). |
| Q-OWN-01 | Ownership | Named owner seat (muse/grok/corey) + support path in README or ledger. |
| Q-LIVE-01 | Live parity | Staging/prod behavior matches tests *or* explicit drift list dated < 30 days (`evidence/sue/<product>/live.md`). |

---

## Reporting

```
product          GID   SUE   Secure Usable Eff  Sup   blockers
psi-interlink    100    ?      /25    /25   /25  /25   ...
agenthq          100    ?      ...
```

- `STANDINGS.md` stays GID-only until SUE is approved.
- New: `gid/SUE-STANDINGS.md` + `gid/sue-standings.jsonl` after wiring.
- Band: SUE 90+ = excellence track; 70-89 = credible; <70 = not superior yet - **even if GID is 100**.

## Calibration examples (expected first run, rough)

| Product | GID today | Likely SUE (guess) | Why |
|---------|-----------|--------------------|-----|
| psi-interlink | 100 | 55-75 | Doctor + charter + cards strong; threat doc / perf budget thin; STATE drift |
| agenthq | 100 | 50-70 | Fail-closed create tests good; paid activate E2E operator-gated; a11y/perf thin |
| conductor (site) | 100 | 45-65 | Offline API green; live CUNI prove blocked; Workers app separate |
| teachaid | 90 | lower | EXEC gaps already signal prove weakness |

## Rollout plan (after approval)

1. Land this doc as `gid/SUE.md` (done as draft).
2. Add `gid/sue.py` **score-only** (no autofix) reading evidence dirs.
3. Pilot on **psi-interlink + agenthq + conductor** only.
4. Publish side-by-side table; do **not** change GID arithmetic.
5. Feed failed SUE checks into `known-gaps.jsonl` as `SUE:*` rows for betterment loops (x100 becomes SUE-closing, not GID churn).

## Explicit non-goals

- Replacing GID hygiene.
- Auto-deploy, auto-spend, or requiring paid Stripe E2E to score.
- Blending GID+SUE into one number that hides weakness.

## Open decisions for Corey

1. Pillar weights equal 25 each - or overweight **Secure** (e.g. 40/20/20/20)?
2. Pilot three products only, or top-10 revenue surfaces first?
3. Should SUE <70 block "shippable" language in marketing even when GID is 100?
