# 01 - Three-tier packaging (DRAFT, modeled)

Modeled prices only (2026-11-28). Anchors in [03-price-anchors.md](03-price-anchors.md); meters in [02-metering-model.md](02-metering-model.md).

## Tier table

|  | Pilot (private deployment) | Team | Enterprise-Gov |
|---|---|---|---|
| Modeled price | $2,500 / mo flat, 3-mo pilot term | $49 / operator seat / mo | Custom annual; modeled floor $30,000/yr |
| Operator seats included | 5 named ArN seats | Per-seat, min 3 | Pooled seats, contract-defined |
| Deployment | Single private Worker in buyer account (wrangler.toml shape) | Hosted tenant or buyer account | Buyer account / VPC-equivalent, air-gap review |
| tasks surface (native) | Included | Included | Included |
| cuni-emit verdicts (native) | Included, cap 4 seats/emit as coded | Included; higher cap via warrant | Included; cap by contract |
| lab-store feed | Status + harness read | + harness record | + harness record |
| evidence viewer + exports | 10 packs/mo included | 50 packs/mo included | Unlimited* (fair-use, see metering) |
| cuni-arms (linked, 4 arms) | Linked status only; calls metered | Included calls allowance, then metered | Included allowance, then metered |
| hire-rail feed | Read-only | Read + annotate | Read + annotate |
| Auth posture | ARN_AUTH_REQUIRED=true recommended | Required | Required + SSO/SCIM via buyer IdP (contract) |
| Support | Email, next-business-day (modeled) | Email + chat, business hours (modeled) | Named contact + SLA (contract-defined, not yet offered) |
| Data residency / retention | Buyer account controls | Contract option | Contract requirement |

\* "Unlimited" is a contract term, not a code property; the Worker has no built-in export quota today (see metering gaps).

## Included surfaces - what each tier actually gates on in code

Gating primitives that exist today in `conductor/src/index.ts` (opened 2026-11-28):

- Seat binding: mutating routes call `resolveSeat` (ArN `X-Agent-Rider`); without a token they bind an anonymous local seat unless `ARN_AUTH_REQUIRED=true`.
- Seat fan-out cap: `POST /api/cuni/emit` refuses (HTTP 402 + REFUSE receipt) when `seats.length > CUNI_MAX_SEATS` (default 4, invalid falls back to 4) - "file a spend warrant."
- Receipts: `receiptForAction` records a `PlatformReceipt` (EXACT/REFUSE) for task/harness/evidence/rail/cuni actions; `GET /api/receipts` lists them.
- Demo kill-switch: `POST /api/demo/push/:id` 404s unless `DEMO_ENABLED=true` - must stay off in every paid tier (proposal; ops owns the flag).

Tier differences above are therefore expressed as: seat count, `CUNI_MAX_SEATS`, `ARN_AUTH_REQUIRED`, which feed/linked surfaces are enabled, and meter allowances. Anything beyond that (SSO, SLA, residency) is contract/process, labeled as such - not a current code claim.

## What is NOT in any tier (do not sell)

- No conformity assessment or legal conclusion from the evidence pack (control_map.md says so itself).
- No benchmark/speed claims (none opened for Conductor).
- No "unlimited AI" - model inference, if any, is buyer-supplied or separately metered; not priced here (UNPRICED).
