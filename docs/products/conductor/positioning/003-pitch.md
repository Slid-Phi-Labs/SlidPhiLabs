# 003 - Pitch

Status: DRAFT. Every line below was checked against code read in cycle 001-002.

## Recommended one-sentence pitch

> Conductor is the control plane above your coding agents: you dispatch an
> intent, each agent works on its own branch under a verified seat and a
> spend cap, every push is reviewed before you see it, and nothing merges
> without your one-tap approval and a receipt.

Truth check: intent->branch (`tasks.ts`), seat+scope (`arn.ts`), cap->402
(`index.ts`), review-before-decision (`review.ts`), fail-closed approve
(`tasks.ts`), receipt per platform action (`PLATFORM_PLAN.md`, `platform.ts`).

## Alternative A - shortest (panel-native)

> You speak. Agents do the git. You keep the merge button.

This extends the shipped tagline ("You speak. Agents do the git." - README,
panel header) with the one fact a buyer needs: the decision stays human.

## Alternative B - proof-led (CuNi)

> Dispatch agents like everyone else - then prove it: CuNi emits byte-identical
> code across languages or refuses, seats and caps bound who may act and how
> far, and every action leaves a receipt.

Truth check: `judgeEmission()` returns EXACT only on byte-identical stdout,
else REFUSE with the divergent seats (`cuni.ts`). Do not use B for audiences
who do not run CuNi workloads; the proof would not apply to their code.

## Lines we must not use (and why)

- "144 languages proven" - README/DEMO state CuNi targets 144 languages; the
  demo in this repo proves 2 seats (Python + JavaScript). Say "proven on the
  demo seats; broader seat claims need a fresh compiler run."
- "Autonomous, no human needed" - false by design; approve is human and
  fail-closed.
- "Deployed / used by teams" - no such evidence in the repo; never invent it.
- "Voice-controlled" as a headline - voice is marked *stretch* in README/panel.
