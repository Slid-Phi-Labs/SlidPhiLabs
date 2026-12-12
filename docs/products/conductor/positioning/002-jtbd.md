# 002 - Job to be done

Status: DRAFT. Grounded in the task lifecycle in code; not interview data.

## The job (one sentence)

When several agents are writing code in parallel, give me one supervised
lane per unit of work - intent -> isolated branch -> automatic review ->
my approve/reject - so nothing reaches main unreviewed and unattributed.

## Job map, matched to shipped code

| Step in the job | Code that does it today |
|---|---|
| Say what to do, not how to git | `createIntent()` forks a workspace per task (`tasks.ts`) |
| Keep agents apart | One task = one branch (`agent/t-...` in demo) |
| Review before human time is spent | `onPush()` runs `runReview()`: diffstat, size, TODO, secret scan (`review.ts`) |
| Never merge blind | `approve()` throws 409 unless `in_review`, reviewed, non-empty, no `block` findings (`tasks.ts`) |
| Know who acted | `resolveSeat()` binds `X-Agent-Rider` -> canonical id, clearance, scope (`arn.ts`) |
| Know what it cost / what was refused | Seat cap -> 402 + REFUSE receipt (`index.ts`, `platform.ts`) |
| Prove behaviour where CuNi applies | `judgeEmission()`: EXACT (byte-identical) or REFUSE with diff (`cuni.ts`) |

## Progress the buyer is really hiring

Not "more code, faster" - that is the generation layer's job (cycle 005).
The progress hired here is: *I can let agents work in parallel without
losing the merge decision, the audit trail, or the spend ceiling.*

## Alternatives the buyer uses today (to validate, not asserted as data)

- Reading every agent PR by hand in a general git host.
- Letting one editor agent work locally and reviewing inline.
- Building internal glue: queues, identity, review bots, and dashboards.

Conductor's claim is only that these pieces already exist together in this
repo; superiority over any specific team's glue is unproven.
