# Perf budget - cuni

Product: **cuni**. SUE-ATTACK Wave A (lab stamp 2026-11-29).

## Budget

| Metric | Budget | Notes |
|--------|--------|-------|
| Hot-path p50 | <= 50 ms (lib/API) or <= 2 s (page TTFB) | Adjust per surface class |
| Hot-path p95 | <= 200 ms / <= 5 s | Investigate regressions |
| Cost / primary action | Documented in price book or \ local | No surprise spend in default tests |
| Idle | Default tests need no live Stripe/CUNI_BIN | Live prove behind env flags |

## Measured

| Date (UTC) | Host | Result | Note |
|------------|------|--------|------|
| 2026-11-29 | windows lab | 1.828 ms / 1000 scans (~0.002 ms/scan, 4186-byte corpus) | `npm test` hot-path timed prove diagnostic (Muse even, SUE-ATTACK) |
| 2026-12-01 | windows lab | 1.592 ms / 1000 scans (~0.002 ms/scan) | betterment x7 re-prove; `npm test` 3/3 |
| 2026-12-07 | windows lab | 2.185 ms / 1000 scans (~0.002 ms/scan, 4186-byte corpus) | betterment x57; `npm test` hot-path diagnostic; 4/4 pass |

Owner seat: grok (odd) / muse review.
