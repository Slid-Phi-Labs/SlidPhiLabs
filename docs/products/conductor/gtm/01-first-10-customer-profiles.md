# Conductor - first-10 customer profile list (DRAFT, internal)

No named companies, logos, or contacts. These are *profiles to find*, not
customers. "First 10" = the first 10 pilot conversations Corey approves,
drawn from the mix below. Why-Conductor uses shipped capabilities only
(see 00-capability-grounding.md).

## Segment A - Multi-agent engineering teams (target: 4 of 10)

Profile: 5-50 engineers already running 2+ coding agents in parallel on one
codebase; pain is supervision - who changed what, which diff is safe.
(Firm-size band is a *targeting choice by us*, not market data.)

Why Conductor:
- One panel shows every agent task, branch, and diff live (3s poll); the
  human's job shrinks to approve/reject.
- Every push gets an automated review (secret/TODO/size/diffstat) before a
  human sees it; approve is blocked until review is clean.
- CuNi EXACT/REFUSE verdict gives a cross-language sameness proof no
  generation agent ships today (see comparison one-pager).
Entry motion: run the local demo on their own throwaway repo (seed script).
Disqualify if: single-agent, single-repo, no review bottleneck.

## Segment B - Regulated / government-adjacent workflows (target: 3 of 10)

Profile: teams whose change process needs an auditable human decision per
change (internal tools, back-office automation, gov contractors' internal
dev). NOT a compliance claim - Conductor has no FedRAMP status.

Why Conductor:
- Fail-closed gate: no merge without a clean automated review; rejection is
  one tap and closes the task.
- Secret scan in the review pass catches committed keys before merge
  (DEMO shot 3 is exactly this case).
- Per-route agent identity scopes (`tasks:post`, `tasks:approve`, ...) and a
  CuNi receipt per platform action give a per-action evidence trail.
Entry motion: pilot on a non-sensitive internal repo only; their security
review reads README + PLATFORM_PLAN (revocation-lag disclosure included -
do not hide it).
Disqualify if: they need a compliance attestation Conductor cannot show.

## Segment C - Platform / DevEx teams (target: 3 of 10)

Profile: platform engineers evaluating Cloudflare Workers + Artifacts or
building internal agent infrastructure; they read code before calls.

Why Conductor:
- Open reference implementation (Apache-2.0): intent -> fork -> agent push ->
  review -> approve/reject on Workers, with storage behind one
  `store.ts` abstraction (Artifacts in prod, MemoryStore locally).
- Surface registry pattern: multiple product surfaces behind one identity
  + receipt scheme - reusable for their own internal platform.
- They can verify everything themselves: `npm test` (52 tests green on the
  shipped dist build, re-run by this GTM track 2026-11-28).
Entry motion: repo link + DEMO.md walkthrough; offer a paired teardown call.
Disqualify if: locked to a non-Workers runtime with no evaluation window.

## Rules for filling the 10

1. A profile becomes a named prospect only with a real, sourced contact -
   added by Corey, never invented by an agent.
2. Mix is a goal, not a quota to fake: an empty slot stays empty.
3. Every outreach uses 05-outreach-drafts.md only after Corey approval.
