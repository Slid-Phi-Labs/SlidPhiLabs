# Perf budget - persisted-registry

Product: **persisted-registry**. SUE-ATTACK Wave A (lab stamp 2026-11-29).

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
| 2026-11-29 | windows lab | *pending first timed run* | Budget stands; add ms row when suite times a hot path |

Owner seat: grok (odd) / muse review.
