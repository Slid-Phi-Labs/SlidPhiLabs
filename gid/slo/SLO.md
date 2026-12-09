# SLO - separate gated scoreboard (2026-11-29)

**All targets below are PROPOSED until Corey ratifies them.** A red SLO gate
means "measured probes missed a proposed target", not a broken promise to a
customer. Nothing here is published externally by the checker.

## Where this sits

- GID = hygiene, SUE = excellence - separate, never blended
  (`gid/rubric-contract.md:10-15`). Both saturate near 100 because they score
  presence and docs in the checkout.
- **SLO is its own scoreboard.** It measures only what checkout checks cannot
  see: are the public lab surfaces reachable right now, do they answer with
  the documented status, and how slow is the slow tail (p95)?
- SLO never folds into GID/SUE/LIVE/PROVE/TASK and there is no mega-score.
  Report side by side, e.g. `GID 100 | SUE 100 | SLO FAIL`.

## Objectives (PROPOSED)

Per endpoint, per checker run: `probes_per_endpoint` timed GETs (default 3,
10 s timeout each). Availability = probes whose status is in
`expected_status` (and whose body contains `body_contains` when set) ÷ probes
attempted. p95 = nearest-rank over successful-probe latencies; with 3 probes
that is the max - a deliberately harsh small-sample tail, labelled as such in
standings. These are single-run spot objectives, not 30-day error budgets;
a ratified version should window `slo-standings.jsonl` over time.

| Surface | Endpoint | Expected | Avail. | p95 | Crit. | Rationale |
|---------|----------|----------|--------|-----|-------|-----------|
| site | `GET /` | 200 | 100% | <=1500 ms | yes | Brand home on the primary host (`README.md:14`, `STATUS.md:9`) |
| site | `GET /llms.txt` | 200 | 100% | <=1000 ms | no | Agent entry point (`README.md:8`) |
| site | `GET /pricing.json` | 200 | 100% | <=1000 ms | no | Canonical prices (`README.md:10`) |
| agenthq | `GET /hq` | 200 | 100% | <=1500 ms | yes | Claim page (`docs/site/AGENTHQ-ACTIVATE.md:13`) |
| agenthq | `GET /api/hq?action=status&name=slo-probe-nonexistent` | 404 `unknown_hq` | 100% | <=1000 ms | yes | Status handler alive + fail-closed shape (`docs/site/api/hq.js:334-344`); 200 shape needs a real slug |
| agent-rider | `GET /.well-known/jwks.json` | 200 | 100% | <=1000 ms | yes | Identity verification depends on it (`docs/site/agents.txt:51`) |
| agent-rider | `GET /.well-known/agent.json` | 200 | 100% | <=1000 ms | no | Discovery manifest (`docs/site/agents.txt:50`) |
| agent-rider | `GET /llms.txt` | 200 | 100% | <=1000 ms | no | Rider agent entry (`docs/site/agents.txt:47`) |
| rider-x402 | `GET /api/x402-products` | 200 | 100% | <=1000 ms | yes | x402 catalog (`docs/site/api/x402-products.js:5`) |
| rider-x402 | `GET /api/x402-products?sku=rider-solo` | 200 + `sample_402` | 100% | <=1000 ms | yes | 402-is-success quote payload (`docs/site/api/x402-products.js:6`, `:614-619`) |
| teachaid | `GET /teachaid` | 200 | 100% | <=1500 ms | no | Lab page (`docs/site/api/agent.js:231`) |
| teachaid | `GET teachaid.fly.dev/api/agent` | 200 | 100% | <=1500 ms | no | Docs conflict: live per `docs/agent-skills/teachaid-spu/SKILL.md:26`, suspended/host stopped per `docs/site/api/agent.js:237` |

Full machine list, sources, and POST-only surfaces that are documented but
never probed: [`endpoints.json`](endpoints.json).

## Gate

- Per endpoint: `PASS` availability >= target and p95 <= target with >=1 success;
  `FAIL` probes ran and missed availability, status, body, or p95;
  `UNVERIFIED` zero successful probes **and** every error is transport-level
  (DNS/connect/TLS/timeout) - the surface could not be judged. An HTTP answer
  with the wrong status is a measured `FAIL`, never `UNVERIFIED`.
- Overall: `PASS` every critical endpoint PASS and no endpoint FAIL;
  `WARN` no critical FAIL/UNVERIFIED but some non-critical endpoint not PASS;
  `FAIL` any critical endpoint FAIL or UNVERIFIED.
- Exit code reflects the gate (deviation from `gid/rubric-contract.md:85`,
  per this track's brief): `0` PASS, `1` WARN/FAIL, `2` usage/config error.

## Hard rules

GET/HEAD only (checker refuses other methods in config), public URLs only,
no auth headers, no credentials, no POST, <=3 probes/endpoint/run by default.
Writes only inside `gid/slo/` (`SLO-STANDINGS.md`, append-only
`slo-standings.jsonl`, `evidence/<run>.json`). No secrets in outputs -
bodies are reduced to status, byte count, and the configured
`body_contains` verdict; response text is never stored.

## Run

```powershell
python gid/slo/slo.py                 # real probes, writes standings
python gid/slo/slo.py --dry-run       # validate config, no network, no writes
python gid/slo/slo.py --endpoint rider-jwks --probes 5
python -m pytest gid/slo/test_slo.py -q   # offline tests (injected fetcher)
```
