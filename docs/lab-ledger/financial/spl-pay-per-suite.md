# spl-pay-per-suite — financial

Updated 2026-12-02. Source: `packages/spl-pay-per-suite`, `docs/site/pricing.json` suite, TOP100 #8 / BETTERMENT-LAB-10-098.

- Canonical meter: first **1 GB free once per address (lifetime)** unpaid, then **$0.25/GB**
  (first 100 paid GiB), **$0.20/GB** bulk, min $0.25.
- Dual-licensed AGPL; paid grant via PCC Pro seats.
- Live tree + package README/description should match $0.25/$0.20 (raised book).
  npm registry copy may still lag until publish with auth.
- Revenue to date: $0 (Stripe last-30-days unfilled).
- Next money step: M3 milestone — Stripe + x402 numbers public, even small.
- Old **$0.05/$0.04** meter retired.

## History

- 2026-08-07: x402 commerce surface; Try Gate retired for freemium suite.
- Price path: ~1.5¢/GB → 1 GB free → 100 GB free → 1 GB free once per address (lifetime) gate
  (08-29). Each step documented in git, none earned revenue.
- 2026-09-05: npm 1.1.9 published. 2026-10-16: LLC attribution.
- 2026-10-28: price truth sweep; owner gratis lane (suite 36/36 tests).
- Rails history: Stripe day-1 (07-29) → x402 08-07 → aligned 08-25.
- 2026-11-30 / 12-02: raised unpaid meter to $0.25/GB (bulk $0.20); ledger SoT fixed.
