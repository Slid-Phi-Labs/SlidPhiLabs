# 004 — Category definition

Status: DRAFT category claim. A category is a claim about where Conductor
sits; it is not a market-size or analyst claim (no such source was opened).

## Category: agent control / governance layer for git work

**Definition.** A system that sits *above* code-generating agents and
*above* agent runtimes, and owns four things neither layer owns end-to-end:

1. **Dispatch** — one intent becomes one isolated unit of agent work
   (task + forked branch).
2. **Identity & authority** — who may act, at what clearance, in what scope
   (Rider seat binding).
3. **Gate** — automatic review, then a human approve/reject that fails
   closed (unreviewed, empty, or `block`-flagged work cannot merge).
4. **Receipts & caps** — each action leaves proof; fan-out that costs money
   stops at a cap with a refusal, not a surprise bill.

## What Conductor is not (category boundaries)

| Not this | Why, from code |
|---|---|
| Not a model | No model weights or inference in `src/`; optional LLM review is a hook over a Workers AI binding (`review.ts`) |
| Not a code generator | Agents push code; Conductor forks, reviews, gates, merges (`tasks.ts`, `store.ts` per README) |
| Not an editor | The panel is a mission-control feed + diff + decision, not an IDE (`public/index.html`) |
| Not an agent runtime/SDK | It hosts no agent loop; it supervises work agents produce elsewhere (cycle 006) |
| Not a git host replacement claim | Repos/branches remain underneath; storage is Artifacts or in-memory (`README.md`) |

## Category sentence for external use

> Coding agents generate. Runtimes execute. Conductor governs: identity,
> review, merge authority, spend caps, and receipts for agent work on git.

## Naming risk to flag honestly

"All-AI git platform" (current README/panel title) invites comparison with
git hosts and generators. The governance framing above is narrower and
matches the code better; renaming the *category line* (not the product name)
is a proposal for the owner, not an edit made here.
