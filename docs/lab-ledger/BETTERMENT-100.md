# BETTERMENT-100 — public aisle stays open

Date: 2026-12-12. Branch: `betterment/pq-x100`.
Surface: `docs/site` public pages and the price book.
No push. No Fly.

Pass 0: closing every `/api` path would take the checkout and the brochure down with the protected doors. The page name and the price have to stay where they were.

This seal locks 100 public HTML routes as open. The checkout paths `/pay`, `/pricing`, `/claim`, and `/api/x402-products` are in the open set. PCC stays $0.25/GB after the first 1 GB, Pro $25/month and $250/year. The token ladder stays $20 / 2,100 through $60 / 7,500.

The gate text does not claim a CAVP or FIPS certificate.

Measure: `node --test api/lib/pq-sentinels-aisle.test.mjs` — pass.
