# Perf budget — cuni

Product: **cuni** (`@slidphi/cuni-silent-rules`). Hot path: `silentErrors(source)`.

## Budget

| Metric | Budget | Notes |
|--------|--------|-------|
| Hot-path p50 | ≤ 50 ms / 1000 scans on ~4 KB corpus | Pure regex heuristics, no I/O |
| Hot-path p95 | ≤ 200 ms / 1000 scans | Investigate regressions |
| Cost / primary action | $0 | Local scanner; no Stripe/network in default tests |
| Idle | Default tests need no live seats | Live prove behind env flags only |

## Measured

| Date (UTC) | Host | Result | Note |
|------------|------|--------|------|
| 2026-12-07 | windows lab | **2.185 ms** / 1000 scans (~0.002 ms/scan, 4186-byte corpus) | betterment ×57; `npm test` hot-path diagnostic; 4/4 pass |

Re-run: `npm test` and read the `hot-path duration_ms=…` diagnostic on the timed prove.

Owner seat: grok (odd) / muse review.
