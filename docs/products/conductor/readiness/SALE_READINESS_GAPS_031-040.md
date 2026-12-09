# Conductor sale-readiness gaps - cycles 031-040 (read-only audit)

Date: 2026-11-28. **Proposals only:** no patch is applied here; the sibling x100 conductor track owns
`C:\Users\ptasz\conductor\src` and panel/test edits. Baseline verified: `npm test` in `C:\Users\ptasz\conductor`
-> **52 pass / 0 fail** (exit 0). Version audited: `conductor` 0.1.0 (package.json).
Severity: **P0** = blocks a first *paid* pilot; **P1** = fix during/before pilot close; **P2** = before general sale.

## 031 - P0 - Auth ships OFF, and turning it ON breaks the panel

- **Evidence:** `src/arn.ts:42-48,132-144` - a missing `X-Agent-Rider` header binds `LOCAL_SEAT {scopes:["*"]}`
  unless `ARN_AUTH_REQUIRED` is exactly `"true"`/`"1"` (`src/arn.ts:55-58`; any other value stays open).
  `wrangler.toml:35` ships it commented at `"false"`. `public/app.js:6,8` sends no `X-Agent-Rider` header,
  there is no human login/session anywhere in `src/`, and `ARN_VERIFY_URL` defaults to a shared public endpoint
  (`https://agentrider.fly.dev/api/rider/verify`, `src/arn.ts:73-74`). `README.md:102,139-140` documents the open default.
- **Buyer impact:** a default deploy lets any caller create intents and approve merges to `main`; flipping the
  switch 401s the buyer's own panel. This is the first line any security questionnaire hits.
- **Smallest fix (patch DESCRIPTION for x100):** default `ARN_AUTH_REQUIRED` fail-closed when a production env is
  selected (keep open only for an explicit local/demo mode); add a panel token field (sessionStorage, never logged)
  that sends `X-Agent-Rider` on every mutating fetch; treat unknown truthy spellings as config errors.
- **Gate:** new worker test: production-default deploy -> `POST /api/intent` without token = 401, with a stubbed valid
  rider = 201, and panel smoke completes intent->approve with the header attached.

## 032 - P0 - Revoked riders stay valid until expiry; permanent seats never age out

- **Evidence:** `src/arn.ts:100-109` and `README.md:109-114`: the verify endpoint checks signature/issuer/expiry only
  (K-05), *not* the revocation table; lag is 15m default, up to 24h issuable, and ~10-year `exp` for permanent seats.
- **Buyer impact:** "revoke this agent now" is unanswerable for a permanent seat - a hard stop for any buyer who cannot
  accept unbounded revocation lag on the merge-approval path.
- **Smallest fix (description):** for `tasks:approve` only, call a revocation-aware gate (or a short-TTL denylist cache,
  e.g. 60s, keyed by `jti`); document the *max* lag as a pilot-contract number and forbid permanent seats in pilot.
- **Gate:** test: rider valid -> approve OK; same `jti` added to denylist -> approve = 403 within the stated lag; create-intent unaffected.

## 033 - P0 - No tenancy, open read routes, workspace token in task JSON

- **Evidence:** no tenant/org keying anywhere in `src/` (only `operator_id?` on claims, `src/arn.ts:25`, never used):
  `MemoryTaskBackend`/`KvTaskBackend` key tasks globally (`src/tasks.ts:33-61`), repos are a single map
  (`src/store.ts:123`), `PlatformLog` is one global list (`src/platform.ts:145-185`). Read routes never call
  `resolveSeat` (`src/index.ts:249-255,280-282`), so `GET /api/tasks` returns every task *including*
  `workspace: {remote, token}` (`src/tasks.ts:21,88`) - a real repo-scoped token under `ArtifactsStore`
  (`src/store.ts:75-80`). Clearance is `L0` on every mutating route including approve (`src/index.ts:259,266`), and the
  local seat carries wildcard scopes, so there is no separation of duties between dispatching and approving.
- **Buyer impact:** one customer's agents, diffs and workspace tokens are readable - and merges approvable - from any
  seat. Multi-tenant sale is impossible; even a single-tenant pilot leaks agent credentials to any panel visitor.
- **Smallest fix (description):** strip `workspace.token` from all GET responses (return it once, on create only);
  require a seat on read routes; raise approve/reject to `L1`+; key tasks/repos/logs by an operator/tenant id
  resolved from the rider and filter every list/get by it.
- **Gate:** cross-tenant test: seat A creates a task -> seat B list/get = empty/404, B approve = 403/404, no token string
  in any GET body.

## 034 - P0 - The "deploy" path is an ephemeral demo: production store is stubbed

- **Evidence:** `ArtifactsStore.listRepos/createRepo/listFiles/writeFiles/diff/mergeBranch/branches` throw
  (`src/store.ts:50,66,91,95,99,104,108`); only `getRepo/forkForTask/readFile` do anything. `wrangler.toml:13-26` comments
  out the `TASKS` KV, `ARTIFACTS` binding and queue consumer, so `npm run deploy` (README.md:76-91) ships the per-isolate
  `MemoryStore` - state survives only while the isolate stays warm (`src/index.ts:56-60,89-103`). README is honest about
  this ("fully functional for demo and judging", l.90-91) - but a pilot buyer reads "Deploy" as production.
- **Buyer impact:** paid-pilot work (tasks, approvals, receipts) can vanish on isolate recycle, and on a real Artifacts
  account core flows throw. "Fully functional" demo language overpromises for a paid context.
- **Smallest fix (description):** make pilot deploy require `TASKS` KV + a completed (or explicitly excluded)
  Artifacts path: fail at startup/deploy-checklist if production env lacks durable bindings; implement/REST-wire the
  seven throwing methods or scope the pilot contract to MemoryStore-with-KV in writing; rename the README Deploy section
  "Demo deploy" until then.
- **Gate:** cold-isolate test: create task -> restart worker instance -> `GET /api/tasks/:id` still returns it; Artifacts-mode
  fork->push->diff->approve completes against a staging binding with zero "enumerate via..." throws.

## 035 - P1 - No billing, metering, or entitlement layer

- **Evidence:** a full-`src/` grep for price/billing/invoice/stripe/payment/subscription/entitlement found only the
  `CUNI_MAX_SEATS` cap returning 402 "file a spend warrant" (`src/index.ts:50,84-87,292-301`), static "spend" *strings*
  in the surface registry including a "$0.05...$1.00" note (`src/platform.ts:58,80,91,102` - copy, not code), and one
  Amplitude "Intent Created" event (`src/amplitude.ts:43-53`). No usage counters per seat/tenant, no quota store,
  no plan check on any route.
- **Buyer impact:** the seller cannot run a paid pilot inside the product: no way to measure metered use, cap a
  customer's spend per-tenant, or prove what was consumed. Billing must be a manual side-agreement at best.
- **Smallest fix (description):** count the pilot meter units the contract names (intents, emits, seats) per tenant in
  KV/D1 on each mutating route and expose `GET /api/billing/usage`; gate over-limit with a per-tenant quota (reuse the
  402 path); keep Stripe/invoicing outside the Worker for the pilot.
- **Gate:** test: N emits across two tenants -> usage endpoint returns exact split counts that reconcile with the receipts log.

## 036 - P1 - Supportability: no health/version endpoint, opaque errors, almost no logs

- **Evidence:** no `/healthz` or `/version` route (`src/index.ts` route table, l.161-327 - only an upstream lab-store
  probe); every error is `{error: message}` with no code, request id, or correlation id (`src/index.ts:116-120`);
  the only server logging in `src/` is three `console.error` lines (amplitude x2, queue x1); version `0.1.0`
  appears only in package.json and the panel footer. Verify/labstore fetches have 8-10s timeouts (`src/arn.ts:70`,
  `src/index.ts:150`) but no retry/backoff, and there is no rate limiting or body-size cap on any POST.
- **Buyer impact:** the buyer's SRE cannot health-check, pin, or diagnose "Conductor is down"; every incident becomes
  a vendor debugging session with no request trail.
- **Smallest fix (description):** `GET /healthz` (bindings + upstream reachability) and `GET /version`
  (semver + build SHA); structured JSON log line per request (route, seat, status, ms, request id echoed in the
  error body); `Retry-After` on 502/503; explicit JSON body cap.
- **Gate:** smoke: `/healthz` 200 with dependency list, forced 400 carries a request id that appears in the log line.

## 037 - P1 - Configuration surface fails open and points at the seller's shared backends

- **Evidence (full surface, `src/index.ts:35-54`, README.md:98-107):**

| Variable | Unset / shipped default | Sale risk |
|---|---|---|
| `ARN_AUTH_REQUIRED` | open (031) | typo'd value also open |
| `ARN_VERIFY_URL` | `agentrider.fly.dev` | buyer's tokens verified by seller infrastructure; no cert/allowlist pinning |
| `CUNI_SERVICE_URL` | `cuni-studio.fly.dev` (`wrangler.toml:31`); unset -> honest 501 (`index.ts:303`) | buyer *source code* is POSTed to a shared Fly service |
| `LABSTORE_URL` | `spl-lab-agent.fly.dev` (`index.ts:147`) | health probe to seller infra, `configured:false` marks it |
| `CUNI_ARMS_URL` | empty -> `linked-external:` placeholders (`index.ts:131-139`) | dead-looking product surface in buyer demo |
| `DEMO_ENABLED` | off; 404 fence (`index.ts:314-318`) - the one fail-closed switch | good; keep |

- There are no named wrangler environments, no startup config validation, and `.dev.vars` is correctly gitignored
  (verified) and holds only Amplitude keys (names only inspected).
- **Buyer impact:** a "deployed for us" instance still sends source and identity checks to the seller's co-mingled
  services, and a config typo silently degrades security instead of failing loudly.
- **Smallest fix (description):** per-environment wrangler config + a boot-time config report route/log that lists the
  *effective* value of every variable above (secrets redacted) and refuses to serve mutating routes when a production
  required-set is missing or unparsable; document the data-flow (what source goes to `CUNI_SERVICE_URL`) in the pilot DPA.
- **Gate:** deploy with `ARN_AUTH_REQUIRED=yes` (typo) -> worker refuses mutating routes with a named config error,
  and the config report shows every effective URL.

## 038 - P1 - Durability/retention of the activity record is demo-grade

- **Evidence:** receipts/feed/harness live in one in-memory `PlatformLog` with 100-entry read windows and no persistence
  (`src/platform.ts:145-185`); KV task index is capped at 500 ids and maintained by read-modify-write
  (`src/tasks.ts:46-51`) - concurrent creates can drop ids from the index; no backup/export/deletion path exists.
- **Buyer impact:** the audit receipts that are the product's proof story ("CuNi receipt per action") evaporate on
  restart and cannot be exported for the buyer's records or erased on contract end.
- **Smallest fix (description):** persist receipts/feed/harness beside tasks in KV (same backend pattern as
  `makeTaskBackend`), make the index append under a per-task key + `list()` prefix scan instead of RMW, and add a
  JSONL export + tenant-delete endpoint.
- **Gate:** restart-then-export test returns pre-restart receipts; 20 parallel creates -> all 20 listed.

## 039 - P2 - Claims/copy hygiene: strong public claims, no legal surface

- **Evidence:** README l.17-25: "behaves *exactly* the same in every language... Python, JavaScript, Go, or any of 144
  languages... byte-identical stdout proven across seats"; panel repeats "one intent, every language,
  byte-identical or refused" (`public/index.html:53-57`), citing one cuni 0.9.0 py/js example. The repo is Apache-2.0
  end-to-end (package.json, footer), and there is no Terms/Privacy/DPA/SLA/support-hours text in `conductor/`.
- **Buyer impact:** three sale risks - (a) "144 languages / every language" is an advertising claim the *shipped
  demo* substantiates for 2; (b) the buyer will ask what license/terms govern a *paid hosted* pilot when the code is
  Apache-2.0 (answer must exist before procurement asks); (c) "or it refuses to build at all" reads as a warranty.
  This is a hygiene finding, not a finding that CuNi's underlying claim is false - it was not re-proven here.
- **Smallest fix (description):** qualify panel/README copy to the languages/seats actually included in the pilot
  ("EXACT across the seats in your pilot, or REFUSE with the diff"), link the receipt that proves each claim, and add
  hosted-pilot terms + privacy/DPA one-pagers (order-form staples; code license stays as-is or changes deliberately,
  not by drift).
- **Gate:** copy sweep: every absolute claim in README/panel carries a linkable receipt or a qualifier; terms/privacy/DPA
  documents exist and are linked from the pilot order form.

## 040 - P2 - Review layer is heuristic-only in practice; AI hook is dead code on the real path

- **Evidence:** `runReview(task, diff)` is called without the `ai` argument (`src/tasks.ts:105`), so `llmSummary` is
  always `null` despite the README architecture line (l.54-56) and `Env.AI` (`src/index.ts:38`); the heuristic layer
  (diffstat, TODO, 5-pattern secret scan - `src/review.ts:29-35,37-72`) is the whole review, and its secret scan is
  the only `block`-grade gate feeding `approve` (`src/tasks.ts:132-138`). The approve path itself is fail-closed
  (in_review + reviewed + no blocks + non-empty diff - good, `src/tasks.ts:114-144`).
- **Buyer impact:** "automated review" sold as LLM-backed is a regex pass; a buyer security review will ask for the
  model, prompt, and data flow and find none wired.
- **Smallest fix (description):** either wire `env.AI` through `TaskService.onPush` (and surface "LLM review: on/off"
  in the panel + receipt) or delete the claim from README/panel and sell the heuristic pass as-is.
- **Gate:** with a stubbed AI binding, pushed task shows a non-null `llmSummary`; without one, review JSON states
  `llmSummary: null` and the panel says "heuristic review only".

## Go / no-go - first paid pilot

**NO-GO for a paid pilot on the buyer's real repositories today.** **GO for a free/paid evaluation on demo or
throwaway repos, single-tenant, seller-operated, with the limits below written into the agreement.**

Must be true before charging against real repos (owner: x100 conductor track unless noted):

- [ ] 031: production deploy fails closed without a rider; the panel sends the token; a human-usable credential story exists.
- [ ] 032: max revocation lag is a contract number; approve path checks revocation; no permanent seats in pilot.
- [ ] 033: reads require a seat; tenancy keys every store/list; workspace tokens never appear in GET responses; approve >= L1.
- [ ] 034: durable bindings (`TASKS` KV + working Artifacts or an in-writing memory-scope); state survives cold start.
- [ ] 035: per-tenant usage counts + quota exist, or the pilot is flat-fee with manual reconciliation named in the order form.
- [ ] 036: `/healthz` + `/version` live; errors carry request ids; one structured log line per request.
- [ ] 037: named pilot environment + effective-config report; source-flow to `CUNI_SERVICE_URL` disclosed in the DPA.
- [ ] 038: receipts persist and export; concurrent creates don't drop tasks.
- [ ] 039: claims qualified to pilot seats; hosted terms + privacy/DPA stapled to the order form (owner: product layer).
- [ ] 040: review copy matches the wired path (AI on/off stated in panel + receipt).
- [ ] `npm test` still 52+/0-fail after all of the above land (regression gate; current baseline verified 2026-11-28).

Not audited (out of fence): the upstream Agent-Rider verify service, the Fly-hosted CuNi/lab-store services,
Cloudflare account settings, and panel XSS/a11y. No file under `conductor/` was modified by this audit.
