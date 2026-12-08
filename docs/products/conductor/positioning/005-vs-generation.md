# 005 - Differentiators vs the generation layer (Copilot / Devin / Cursor)

Status: DRAFT. External claims below use only official sources opened
2026-11-28 (fetch, HTTP 200). Conductor does not compete on generation
quality and must never claim it does - no benchmark was run.

## What the official sources say they do

| Product | Official self-description (opened) | Source |
|---|---|---|
| Muse | "an AI assistant that helps you write, understand, and ship software" - Assistive (suggests as you type) + Agentic (researches, plans, edits, reviews PRs, prepares tasks for your review) | [About Muse](https://docs.github.com/copilot/get-started/about-github-copilot) |
| Devin (Cognition) | "the first AI software engineer ... plan and execute complex engineering tasks", equipped with shell/editor/browser in a sandbox; its 13.86% SWE-bench figure is Cognition's 2024 claim about *Devin*, never to be restated as a Conductor comparison | [Introducing Devin](https://cognition.com/blog/introducing-devin) |
| Cursor | AI pair programming: "the agent works alongside you... reads your codebase, makes changes to files, runs shell commands"; you review generated code and iterate in the editor | [Cursor: AI pair programming](https://cursor.com/help/ai-features/ai-pair-programming) |

## The honest difference: different layer, not better model

| Dimension | Generation layer (above) | Conductor (this repo) |
|---|---|---|
| Primary output | Code / PRs produced by a model | A governed lane: task, branch, review, decision, receipt |
| Where the human sits | In the editing loop, reviewing generated code | At the gate: intent in, approve/reject out |
| Identity | The vendor's account/agent | Per-action Rider seat: canonical id, clearance L0-L4, route scope (`arn.ts`) |
| Merge safety | PR review in the host workflow | Fail-closed in code: `approve()` 409s unless reviewed, non-empty, zero `block` findings (`tasks.ts`) |
| Spend control | Vendor plan/credits (not specified here) | `CUNI_MAX_SEATS` cap -> HTTP 402 + REFUSE receipt (`index.ts`) |
| Cross-language proof | Not claimed in sources opened | CuNi EXACT/REFUSE on byte-identical stdout (`cuni.ts`) - where CuNi applies |

## Coexistence line (use this, not a fight)

> Keep your generator. Conductor is the layer that decides whether its work
> may land - under whose seat, at what cap, with what receipt.

## Claims forbidden from this file

- No speed, quality, benchmark, price, or adoption comparison (no source run).
- No "replaces Copilot/Devin/Cursor" - Conductor generates no code itself.
- Devin's SWE-bench number must never appear next to a Conductor claim.
