# Perf budget — agent-rider-quickstart

Product: **agent-rider-quickstart**. SUE-ATTACK 1hr evidence stamp 2026-11-29.

## Budget

| Metric | Budget |
|--------|--------|
| Hot-path p50 | <= 50 ms (lib) / <= 2 s (page) |
| Hot-path p95 | <= 200 ms / <= 5 s |
| Cost | 0 dollars default tests; live spend opt-in only |
| Idle | No Stripe/CUNI_BIN required for default suite |

## Measured

| Date | Result |
|------|--------|
| 2026-11-29 | pending first timed run — budget stands; see duration_ms in tests when available |

Also used for SUE E-BUDGET-01 / E-HOT-01 evidence path.

## Wave B measure

| Date | Mean |
|------|------|
| 2026-11-29T01:25Z | 0.146 ms host microbench proxy (see HOT.md) |
