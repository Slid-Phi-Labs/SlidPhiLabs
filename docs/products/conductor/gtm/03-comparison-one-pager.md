# Conductor - comparison one-pager (DRAFT)

Question buyers ask: "Is this another coding agent, or another SDK?"
Answer: neither. Conductor is the supervision layer between them.

## vs generation agents (agents that write the code)

Representative opened source: GitHub docs, "GitHub Copilot on GitHub.com"
(docs.github.com/en/copilot/concepts/..., opened 2026-11-28): Copilot can
"plan and make changes, review pull requests, and automate repository
tasks" from a conversation, with sessions continuing across web/IDE/CLI and
work executing in cloud sandboxes / Actions runners.

| | Generation agent (e.g. Copilot cloud agent) | Conductor |
|---|---|---|
| Primary job | Produce the change | Govern changes from any agent |
| Human interface | Conversation + PR workflow on the host platform | Intent in; one-tap approve/reject in one panel |
| Merge gate | Host platform's PR review process | Built-in: automated review must be clean or approve is refused |
| Sameness proof | None documented in opened source | CuNi EXACT/REFUSE verdict (byte-identical stdout across seats, or refusal with diff) |
| Agent identity | Platform account/session | Scoped rider token per route; fail-closed mode available |
| Self-host / inspect | Vendor-hosted | Apache-2.0 repo; local demo on in-memory store |

Positioning line: **Keep your generation agents. Conductor is where their
work lands, gets reviewed, and gets a human decision - with a receipt.**
Conductor does not claim to write better code than any generation agent,
and no benchmark supports such a claim.

## vs raw Cloudflare Agents SDK (building your own agent runtime)

Opened source: "Build Agents on Cloudflare" (developers.cloudflare.com/
agents/, opened 2026-11-28): each agent is a Durable Object with durable
identity, local SQL storage, real-time connections, scheduled work, tools
(workspace, browser, MCP, payments...). It is a runtime for hosting agents -
you still design the product on top.
Opened source: Cloudflare Artifacts (developers.cloudflare.com/artifacts/):
"Versioned storage that speaks Git... a repository per project, user,
session, or task" - requires Workers Paid. Conductor's store layer targets
exactly this binding, with a MemoryStore fallback for local/demo use.

| | Raw Agents SDK (+ Workers/Artifacts) | Conductor |
|---|---|---|
| What you get | Agent runtime primitives | A working git-supervision product on Workers + Artifacts |
| Task/branch/diff UI | Build it | Shipped panel (live feed, diff viewer, approve/reject) |
| Review gate | Build it | Shipped heuristic review; Workers AI hook point |
| Cross-language proof | Build it | CuNi emit + verdict endpoint shipped |
| Time to first demo | Your project plan | `npm install && npm test && npm run dev` |

Positioning line: **The SDK hosts agents. Conductor is a finished answer
to one job - supervising agent-written changes to a codebase - that you
can run, read, and fork today.**

## Sources opened for every external claim above
1. developers.cloudflare.com/agents/ - Agents SDK runtime description.
2. developers.cloudflare.com/artifacts/ - Artifacts description + Paid-plan note.
3. docs.github.com Copilot concepts - generation-agent capabilities/session model.
Conductor-side claims: conductor/README.md, DEMO.md, PLATFORM_PLAN.md.
No pricing, market-size, or performance numbers are asserted anywhere here.
