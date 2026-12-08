# Show HN - Agent Rider Network (ArN) - paste pack
# Built 2026-12-03; verified 2026-12-06. Numbers dated. Owner posts (ship_go).

## Title (<=80 chars)
Show HN: ArN - product OS to run and govern agents with your team

## URL
https://spl-arn.fly.dev

## Text (paste into Show HN)

https://spl-arn.fly.dev

ArN (Agent Rider Network) is a product OS for agents and the humans who run them.

The vision: one desk where a team runs agents the way they run a product - one URL, one account, one workspace, one meter-token ledger, one mandate chain. Identity, budgets, tool policy, memory, and receipts are OS services. Lab programs (PSI thrift/memory, Rider identity, Warrant, Tollkeeper, PERsiST, AgentHQ, AwLPay, Chamber) plug in as engines underneath that desk, not as nine competing front doors.

Why this exists: agent stacks today are a pile of frameworks, gateways, and dashboards. Spend is opaque. Tool calls are deny-by-default nowhere. Identity is a API key in a .env. When something goes wrong there is no mandate trail and no receipt. ArN is the bet that agents need an operating system, not another chat wrapper.

Live now (0.9.8-os, healthz green):
- Passport / Interlink identity + JWKS-shaped crypto
- MandateChain grants + Outcome Bonds
- Meter tokens fail-closed (1 token = $0.01)
- MCP (OAuth 2.1 + PKCE) + A2A + AG-UI live SSE
- BYO LLM gateway + HITL channels
- First-party engines under the OS: Warrant, Tollkeeper, PERsiST memory, AgentHQ room, meter thrift

Thrift engine numbers (PSI corpus under ArN - keep these as separate headlines, not one blended "% saved"):
- Cache hit ~= 95.8-95.9% (sticky prefixes / CacheLint-class behavior on the dated corpus)
- Cost-basis savings ~= 84.8-85.0% under stated Anthropic-class weights (cached input 0.1x, etc.)
- Avoid / diet / fold-demo stay separate meters; we do not collapse them into a vanity figure

Try it:
1. Open https://spl-arn.fly.dev and register
2. Pilot: https://www.slidphilabs.com/claim - code SPL-ArN-pilot2026 -> 2,000 meter tokens ($20) once per ArN account
3. OS facts: https://spl-arn.fly.dev/llms.txt and /AGENTS.md
4. Identity engine (JWKS / seats): https://agentrider.fly.dev
5. PSI engine shop (optional, separate SKU): https://www.slidphilabs.com/persist - Meter 7,900 tokens ($79)/mo

Commercial: Team seats and token packs via lab Stripe/x402/AwLPay. Source is commercial; happy to dig into architecture in the thread. Cherry Hill lab (Slid Phi Labs).

What I want from HN: tear into the OS framing. Is "product OS for agents" the right abstraction, or should this stay a gateway? Where would you graft first - Passport, MandateChain, or the thrift engine?

## Reply desk (day-1)
- Pricing -> tokens-first peg; Team 7,900 ($79); pilot 2,000 ($20); cite llms.txt
- vs LangSmith / AgentCore / Portkey -> ArN is product OS desk; those are eval/runtime/gateway peers; honest gaps: enterprise IdP, LangSmith time-travel, AgentCore microVMs
- Open source? -> commercial OS; engines/patterns discussable; PSI has AGPL grandfather note for pre-2026-10-28 only
- Numbers fake? -> dated corpus labels; cache != cost; fold is demo-only; no savings guarantee
- slid-llm? -> local lab brain; does not automatically lift ArN thrift headlines
- Discord? -> not required; in-OS AgentHQ room on the desk (Engines -> AgentHQ -> Ensure room)

## Owner-post checklist
1. [ ] Confirm https://spl-arn.fly.dev/healthz still green (0.9.8-os)
2. [ ] Confirm pilot redeem SPL-ArN-pilot2026 still listed on /api/payments/forms
3. [ ] Open https://news.ycombinator.com/submit as yourself (owner account)
4. [ ] Title exactly: Show HN: ArN - product OS to run and govern agents with your team
5. [ ] URL: https://spl-arn.fly.dev - paste Text body above
6. [ ] Stay for comments 2-3h; lead with healthz / llms.txt / dated corpus - no invented %
7. [ ] No reply-driven Fly/push/Stripe without exact-word go
8. [ ] After post: mark S079 done with HN URL evidence

## Verification 2026-12-06
- healthz version=0.9.8-os; agenthq + warrant engines true
- peg usd_cents_per_token=1 matches local pricing.json token.usd_cents_per_token
- paste_ready=true; public_post=needs_go (S079)
