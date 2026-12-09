# Conductor - Positioning (consolidated, cycles 001-008)

Status: DRAFT for owner review. No spend, no external send, no deployment or
customer claim is made anywhere in this folder. Sources: conductor code and
docs opened file-by-file; external products only from official pages opened
2026-11-28 (see cycles 005-006). Detail lives in the cycle files; this is
the one-page synthesis.

## Buyer and job

- **Buyer:** the eng/platform lead whose team already runs multiple coding
  agents on one codebase.
- **Job:** one supervised lane per unit of agent work - intent -> isolated
  branch -> automatic review -> human approve/reject - so nothing reaches
  main unreviewed, unattributed, or over a spend cap.
  (Detail: [001-buyer.md](001-buyer.md), [002-jtbd.md](002-jtbd.md).)

## Pitch

> Conductor is the control plane above your coding agents: you dispatch an
> intent, each agent works on its own branch under a verified seat and a
> spend cap, every push is reviewed before you see it, and nothing merges
> without your one-tap approval and a receipt.

Alternatives and banned lines: [003-pitch.md](003-pitch.md).

## Category

**Agent control / governance layer for git work** - above generators (which
write code) and above runtimes (which execute agents). It owns dispatch,
identity & authority, the review/merge gate, and receipts with spend caps.
It is not a model, not a generator, not an editor, not an agent runtime.
(Detail: [004-category.md](004-category.md).)

## Differentiation

- **Vs generation (Copilot / Devin / Cursor):** different layer, no quality
  claim. Keep your generator; Conductor decides whether its work may land -
  under whose Rider seat, at what cap, with what receipt.
  ([005-vs-generation.md](005-vs-generation.md).)
- **Vs Cloudflare Agents SDK:** the SDK gives an agent state, scheduling,
  and tools on Durable Objects; Conductor governs the git work agents
  produce. They compose; Conductor is not built on the SDK today.
  ([006-vs-agents-sdk.md](006-vs-agents-sdk.md).)

## Proof stack

Rider seats (who, clearance, scope) -> Warrant caps (fan-out stops at 402
with a REFUSE receipt) -> heuristic review (secret `block`, fail-closed
approve) -> CuNi EXACT/REFUSE (byte-identical or refused with the diff) ->
a receipt per action. Each layer's limit travels with its claim.
(Detail: [008-proof-stack.md](008-proof-stack.md).)

## Anti-positioning (say it out loud)

Not for solo devs wanting autocomplete, teams wanting no human gate, anyone
needing instant revocation or a production multi-tenant SaaS today, or
anyone who would run it with `ARN_AUTH_REQUIRED` off and call it governance.
(Detail: [007-anti-positioning.md](007-anti-positioning.md).)

## Evidence base (what was actually verified for this folder)

- Code read in full: `README.md`, `DEMO.md`, `PLATFORM_PLAN.md`,
  `src/platform.ts` (6 registry surfaces), `src/arn.ts`, `src/cuni.ts`,
  `src/review.ts`, `src/tasks.ts`, `public/index.html` (7 panel tabs),
  `package.json` (0.1.0, Apache-2.0); `src/index.ts` seat/cap lines via search.
- Counts (command-run, not a test pass): 9 files in `src/`, 4 test files in
  `tests/`, 63 `test(/it(` grep hits. `npm test` was **not** run in this
  track - it builds into the shared conductor checkout owned by the other
  loop; the README's "52 tests, all green" line is therefore quoted intent,
  not a result observed here.
- External: 4 official pages fetched HTTP 200 (GitHub Copilot docs,
  Cognition Devin post, Cursor help, Cloudflare Agents docs).
