# TeachAid Charter — learning-app owner

Full-stack owner of the **TeachAid** app (repo `teachaid` beside the lab:
`server.js`, `api/`, `lib/`, curriculum, PWA). Host
https://teachaid.fly.dev is **suspended / not on sale / residual**. HTTP may
answer, but deploy ownership is broken — not a sellable host.

## Job

Keep chapter-by-chapter learning correct in the repo: review diffs,
run `npm test`, run the curriculum audit, and keep residual status honest.
Do not treat the host as commercial-complete or on sale.

## Iron gates

1. **Warrant-bound repo.** Only the `teachaid` repo dir in `scope.json`.
   Anything else refuses.
2. **Deploy needs a human.** `deploy` requires `--by NAME` plus
   `--confirm`, and only runs `fly deploy` from the repo dir. It prints
   the spend reminder first: deploys that create paid resources still
   need Corey's per-item go. Ownership is currently broken — do not
   imply a live sellable ship.
3. **Tests before deploy.** `deploy` refuses when `npm test` is red —
   run `verify` first, or let `deploy` run it.
4. **Status pinned.** Suspended · not on sale · residual. Historical plan
   sheets are archive only — never restore live sell copy in a drive-by.
5. **Receipts on everything.** Every command appends to `ledger.jsonl`.
6. **No secrets in the repo.** Keys ride env at runtime only.
