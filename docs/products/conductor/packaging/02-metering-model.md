# 02 — Metering model (DRAFT)

Four meters, each tied to a code surface opened 2026-11-28. Rates are modeled; arm-call cents mirror the existing catalog (third source, do not fork prices — see note).

## Meters

| # | Meter | Unit | Code source (opened) | Modeled rate |
|---|---|---|---|---|
| M1 | Operator seats | Named ArN seat-month (distinct `agentId` bound via `resolveSeat`) | `index.ts` mutating routes; `platform.ts ownerSeat` | Team $49/seat-mo; Pilot 5 incl. |
| M2 | Verified actions | One `PlatformReceipt` (EXACT or cap-REFUSE) via `receiptForAction` / emit verdict | `index.ts receiptForAction`; `cuni.ts judgeEmission` EXACT/REFUSE | Incl. allowance, then $0.02/action (modeled) |
| M3 | Cuni arm calls | One hosted arm call (check/seats/emit/ingest) | `arms/*.json` manifests + `catalog.csv` rows | Catalog cents: check 10c, seats 2c, emit 25c, ingest 25c |
| M4 | Evidence exports | One `export_pack.py` pack (trail + pubkeys + fingerprints + manifest) verified by `verify_pack.py` | `evidence/export_pack.py`, `verify_pack.py` | Incl. packs/mo per tier, then $5/pack (modeled) |

## Meter details

### M1 — Operator seats
A seat is a human or agent identity that can take mutating actions (intent, approve/reject, push-review, harness record, evidence record, rail annotate, cuni emit). Read-only viewers of `GET` feeds are not operator seats (proposal: free viewers, like Vercel viewer seats — see anchors). Counting rule: distinct `agentId` with >=1 mutating call in the month, excluding the anonymous local seat when auth is required.

### M2 — Verified actions
Every mutating route already emits a receipt, so the receipt log IS the meter (newest-first, in-memory today — durable storage is a pre-launch gap). Cap-REFUSE receipts count as verified actions at 0.5x (proposal: the refusal is the product working, but no emit compute ran). Free reads (`/api/platform/surfaces`, `/api/receipts`, feeds) are never metered as actions.

### M3 — Cuni arm calls
Four arms, prices already published in two places that must stay in sync (`rider-x402` PRODUCTS per arms/README, and `accountable-crew/sponsors/sources/catalog.csv` — 15 data rows opened, cuni rows: check 10c, seats 2c, emit 25c, ingest 25c). Caps from manifests: 8 MB in, 120 s run (emit also 16 MB out). Conductor's own `/api/cuni/emit` is a separate native path (fan-out capped by `CUNI_MAX_SEATS`); do not double-charge a native emit as an arm call.

### M4 — Evidence exports
One export = one pack directory from `export_pack.py` (stdlib-only, offline, pubkeys only — never `.key` files) whose `verify_pack.py` manifest check passes. Meter the successful export, not the file copies inside.

## Allowances (modeled)

| Meter | Pilot | Team (per seat) | Enterprise-Gov |
|---|---|---|---|
| M2 verified actions | 5,000/mo incl. | 2,000/seat-mo pooled | Contract pool |
| M3 arm calls | Metered from 1st call | $10/seat-mo arm credit pooled | Contract pool |
| M4 evidence exports | 10/mo incl. | 50/mo incl. | Contract pool |

## Implementation gaps before this can bill (proposals, not edits)

1. Receipt/feed/harness logs are in-memory (`PlatformLog` maps) — need KV/D1/Durable Object persistence before meter counts are auditable.
2. No usage endpoint exists (`GET /api/usage` is a proposal for the system track; not built here).
3. No Stripe objects: rates above are documents only, per track rules.
4. `CUNI_SERVICE_URL` emit-service compute cost is external to the Worker — see cost floor UNPRICED items.
