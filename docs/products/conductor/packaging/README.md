# Conductor — packaging & pricing (DRAFT, modeled only)

Status: **DRAFT — no live prices, no Stripe objects, no charge.** Every dollar below is a modeled anchor for discussion. Accessed 2026-11-28.

Commercial layer only. This pack does not edit `conductor/src` (owned by the system loop) and does not claim customers, revenue, or deployment.

## Contents

- [01-tiers.md](01-tiers.md) — Pilot / Team / Enterprise-Gov, surfaces per tier
- [02-metering-model.md](02-metering-model.md) — seats + verified actions + arm calls + evidence exports
- [03-price-anchors.md](03-price-anchors.md) — opened competitor pricing, named + dated
- [04-cost-floor.md](04-cost-floor.md) — Cloudflare-based cost floor (estimates labeled)
- [05-pricing-page-draft.md](05-pricing-page-draft.md) — customer-facing draft copy
- [CYCLE-LOG.md](CYCLE-LOG.md) — cycles 011-020, one line each

## Code surfaces opened (the thing being packaged)

| Surface (platform.ts SURFACES, 6 entries) | Mode | Proof binding (as coded) |
|---|---|---|
| tasks | native | task review (heuristic + LLM) + merge commit |
| lab-store | feed | lab-store CuNi receipt + harness log |
| evidence | feed | verify_pack receipt + control_map/risk/incident |
| cuni-arms | linked | check-kind envelope receipt per arm call |
| hire-rail | feed | rail check-receipt + DM signature annotation |
| cuni-emit | native | CuniVerdict EXACT or REFUSE with diff |

Sources: `C:\Users\ptasz\conductor\src\platform.ts:32-104`, `...\src\index.ts` (routes), `...\src\cuni.ts` (verdict), `...\wrangler.toml` (Workers + assets, KV/Artifacts commented).

## Honesty rails

- No invented customers, logos, revenue, benchmarks, or "deployed at" claims anywhere in this pack.
- Every external price names its source page and access date; re-verify before publishing.
- Anything not priced from an opened page is labeled UNPRICED or ESTIMATE.
