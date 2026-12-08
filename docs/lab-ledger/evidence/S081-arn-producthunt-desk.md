# Product Hunt desk draft - ArN (Agent Rider Network)

Built 2026-12-07 for SOLIDIFY S081. **Draft only - do not submit/publish without ship_go.**

## Existing private PH draft (if still open)

- Launch id: `AFHBRBIXI2HFKVLGAFVXTKPDZZKSU2LTDL`
- Editor: https://www.producthunt.com/posts/new/AFHBRBIXI2HFKVLGAFVXTKPDZZKSU2LTDL
- Maker: `corey_slid_phi`
- Prior planned day: 2026-12-03 Pacific (may need reschedule - confirm via PH `get_launch_context`)
- Status intent: **draft / not submitted**

If that editor 404s, recreate with fields below via PH MCP (`start_launch`) - still draft-only.

## Composer fields (limits)

| Field | Value | Limit check |
|-------|-------|-------------|
| Name | ArN | <=40 |
| Tagline | Product OS to run and govern your agents | <=60 |
| Product URL | https://spl-arn.fly.dev | canonical OS |
| Description | see below | 6-500 |
| Topics | Artificial Intelligence, Developer Tools, SaaS | max 3 |
| Categories | AI Agents, AI Coding Agents, Authentication & identity | max 3 |
| Pricing | free_options (Builder free; Team paid) | |
| Maker | solo / Corey Ptaszenski | |
| Funding | bootstrapped | pre_seed | |
| Shoutouts | `[]` (declined) | |

### Description (paste)

ArN is the product OS for agents and the humans who run them. One URL, one account, one workspace, one meter-token ledger, one mandate chain. Identity, budgets, tool policy, memory, and receipts are OS services - not nine competing front doors.

Live now (0.9.8-os): Passport/Interlink, MandateChain + Outcome Bonds, fail-closed meter tokens (1 = $0.01), MCP (OAuth 2.1), A2A, AG-UI, BYO LLM gateway, HITL. Engines underneath: Warrant, Tollkeeper, PERsiST, AgentHQ, PSI thrift.

Try: register on spl-arn.fly.dev | pilot code SPL-ArN-pilot2026 (+2,000 tokens once) | facts at /llms.txt. Team $79/mo (7,900 tokens) via lab Stripe.

### Additional links

- Identity / JWKS seats: https://agentrider.fly.dev
- Lab Rider page: https://www.slidphilabs.com/rider
- Claim pilot: https://www.slidphilabs.com/claim
- Pay Team: https://www.slidphilabs.com/pay?sku=arn-team

## First-day maker comment (desk)

Thanks for checking ArN. Short map:

1. Product OS desk -> https://spl-arn.fly.dev (not a chat wrapper)
2. Facts contract -> /llms.txt and /healthz
3. Pilot -> SPL-ArN-pilot2026 once per account ($20 tokens)
4. PSI thrift/memory shop stays separate -> https://www.slidphilabs.com/persist
5. We never invent a blended "% saved" - cache hit and cost-basis stay separate headlines

Happy to dig into MandateChain, meter honesty, or MCP OAuth in the thread.

## Owner checklist (submit day)

1. [ ] Preview in PH editor; gallery >=3 screenshots if available
2. [ ] Confirm product URL still https://spl-arn.fly.dev (or owner-chosen canonical)
3. [ ] Prices match pricing.json: arn-builder $0 | arn-team $79/mo | arn-team-year $790/yr
4. [ ] Do **not** claim parked Rider features (file share, AMP settle, Nitro) as live
5. [ ] `submit_launch` / Publish only with explicit ship_go
6. [ ] After live: mark S081 still done; add PH URL to evidence JSON

## SoT cites

- https://spl-arn.fly.dev/healthz | /llms.txt
- SlidPhiLabs/docs/site/pricing.json (arn plans)
- Show HN paste: evidence/S008-arn-show-hn-paste.md
