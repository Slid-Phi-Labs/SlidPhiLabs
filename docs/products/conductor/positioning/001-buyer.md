# 001 — Buyer

Status: DRAFT positioning. No customers, revenue, or deployment are claimed.

## Primary buyer (hypothesis, to validate in interviews — not a customer claim)

The engineering lead / platform owner on a small team that is already letting
more than one coding agent touch the same repo and now needs one place to
dispatch, review, and merge-or-reject that work.

Why this buyer fits code that exists today:

- The human interface in code is intent in, decision out: `POST /api/intent`
  creates one task + forked workspace; approve/reject are the only merge
  decisions ([conductor/README.md](/C:/Users/ptasz/conductor/README.md),
  [conductor/src/tasks.ts](/C:/Users/ptasz/conductor/src/tasks.ts)).
- Every push gets a review before a human decides
  ([conductor/src/review.ts](/C:/Users/ptasz/conductor/src/review.ts)).
- Mutating routes can bind an ArN Rider seat (clearance + per-route scope)
  instead of an anonymous caller
  ([conductor/src/arn.ts](/C:/Users/ptasz/conductor/src/arn.ts)).

## Economic buyer vs user

| Role | Person | What they care about in this codebase |
|---|---|---|
| User | Operator dispatching intents | Live task feed, diff, review, one-tap approve/reject (panel, 7 tabs) |
| Buyer | Eng/platform lead | Fail-closed merge, seat identity, spend caps, receipts |
| Blocker | Security reviewer | Secret-scan block, `ARN_AUTH_REQUIRED`, revocation lag (must be disclosed) |

## Who this is not the buyer for

See [007-anti-positioning.md](007-anti-positioning.md). In one line: a solo
developer who wants faster autocomplete in their editor does not need a
control plane.

## Honest limits that shape the buyer today

- Version 0.1.0, Apache-2.0, built for a Cloudflare competition
  ([conductor/package.json](/C:/Users/ptasz/conductor/package.json),
  panel footer). Not sold as a hosted, supported product in these docs.
- Without `ARN_AUTH_REQUIRED=true`, mutating routes bind the anonymous local
  seat. A security-conscious buyer must flip it — say so in every demo.
