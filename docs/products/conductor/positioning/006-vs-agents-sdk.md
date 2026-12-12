# 006 - Differentiators vs Cloudflare Agents SDK (runtime primitives)

Status: DRAFT. External claim source opened 2026-11-28 (fetch, HTTP 200):
[Build Agents on Cloudflare](https://developers.cloudflare.com/agents/).

## What the official source says Agents on Cloudflare provides

Per the opened page: build and host AI agents on Cloudflare - each agent is a
Durable Object with a durable identity, local SQL storage, real-time
connections (WebSockets), scheduled/recoverable work, harnesses (Lifecycle +
capabilities via `.use()`), and tools (workspace, sandbox, browser, web
search/fetch, MCP servers, payments). It is the substrate you build an agent
*on*: runtime, state, scheduling, channels (chat/voice/email/Slack/webhooks).

## Where Conductor sits relative to it

| Dimension | Cloudflare Agents SDK | Conductor |
|---|---|---|
| Question it answers | "How do I run a stateful agent?" | "May this agent's git work land, and can I prove the decision?" |
| Unit of work | Agent instance (Durable Object) | Task: intent -> branch -> review -> merged/rejected (`tasks.ts`) |
| Identity | Durable identity per agent instance (per opened page) | Rider seat bound per mutating call: clearance + route scope (`arn.ts`) |
| Human gate | Human-in-the-loop is a pattern you build | Built in: heuristic review + fail-closed human approve (`review.ts`, `tasks.ts`) |
| Proof object | Logs/metrics/traces (observability, per opened page) | CuNi receipt per platform action; EXACT/REFUSE verdicts (`platform.ts`, `cuni.ts`) |
| Runs on | Workers / Durable Objects | Workers + Artifacts binding, in-memory fallback for demo (README) |

## Positioning line

> The Agents SDK gives an agent somewhere to live. Conductor decides whether
> what it shipped may merge - and keeps the receipt. They compose; they do
> not substitute.

A team could build its coding agent on the Agents SDK and still need the
dispatch/review/merge/cap layer Conductor already implements. Conversely,
Conductor today runs no Agents SDK agent - do not claim an integration that
is not in `src/` (checked: 9 files, no `agents` package in `package.json`).

## Forbidden claims

- "Built on the Agents SDK" - false today; Conductor is plain Workers TS.
- Any scale/throughput comparison - none measured.
- Any claim about Agents SDK pricing or limits - not opened, not stated.
