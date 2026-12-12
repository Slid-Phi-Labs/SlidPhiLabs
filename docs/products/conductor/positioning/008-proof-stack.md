# 008 - Proof stack story

Status: DRAFT narrative; every layer names its code and its limit.

## The story in one paragraph

Conductor's pitch is not "trust the agent." It is a stack of small,
checkable proofs: a **Rider seat** says who acted and what they were
allowed to do; a **Warrant cap** says how far spend may fan out before the
system refuses; a **review** says a machine looked before a human did; a
**CuNi verdict** says emitted code behaved identically - or was refused;
and a **receipt** ties each action to a hash you can re-open later.

## Layer by layer

| Layer | Claim a buyer can repeat | Mechanism (opened code) | Limit that must travel with the claim |
|---|---|---|---|
| Rider seats | "Every mutation is attributable to a verified seat." | `X-Agent-Rider` -> verify endpoint -> canonical id, clearance L0-L4, per-route scopes `tasks:post/approve/complete`, `dm:send` (`arn.ts`, `index.ts`) | Only when a token is sent or `ARN_AUTH_REQUIRED=true`; revocation lag K-05 (cycle 007 #5) |
| Warrant caps | "Fan-out stops at the cap, with a refusal on record." | `CUNI_MAX_SEATS` default 4; over-cap -> 402 + REFUSE receipt "file a spend warrant" (`index.ts`, `platform.ts`) | Cap covers CuNi seat fan-out here; other surfaces record cap notes and link out, Conductor never proxies their paid verbs (`PLATFORM_PLAN.md`) |
| Review gate | "No push reaches a human - or main - unreviewed." | Heuristic review always runs (diffstat, size, TODO, 5 secret patterns -> `block`); `approve()` 409s on unreviewed/empty/blocked (`review.ts`, `tasks.ts`) | Heuristic, not a security audit; LLM layer only with an AI binding |
| CuNi EXACT/REFUSE | "Identical everywhere, or refused with the diff." | `judgeEmission()` compares stdout byte-for-byte -> EXACT + `stdoutHash`, else REFUSE + divergent seats + diff (`cuni.ts`) | Demo proves 2 seats (py/js); service path returns honest 501 with no `CUNI_SERVICE_URL` (README) |
| Receipts | "Each action leaves an inspectable record." | `PlatformLog.recordReceipt()` `{action, actor, sourceHash, status}` -> `GET /api/receipts`, Platform tab (`platform.ts`) | In-memory log is demo-scoped, newest-first; not an immutable ledger claim |

## How to demo the stack (matches DEMO.md shots, reordered by proof)

1. Dispatch an intent -> show the task, its branch, its seat.
2. Push with a planted secret -> review `block` -> approve refuses (409).
3. Push clean code -> approve merges; show the receipt.
4. Emit CuNi to 2 seats -> EXACT; ask for 5 seats -> 402 REFUSE receipt.
5. Close on the receipt list: every step above is on it.

## Forbidden upgrades to this story

"Tamper-proof", "compliance-certified", "audit-grade", "guaranteed
correct" - none is implemented or certified in this repo. The receipts are
inspectable records, not a compliance claim.
