# Lab products ranked by market-cap potential

Method: (a) addressable market size, (b) willingness to pay,
(c) defensibility from what the lab already built, (d) distribution
path. Scores are judgment, not data - challenge them. Prices and
statuses below are as observed 2026-11-27; the lab reprices often.

## How to read this

- **Rank** is enterprise-value potential, not current revenue
  (incoming is $0 until Stripe last-30-days fills - see lab ledger).
- Components of a bigger story (rider-api vs agent-rider) rank with
  their story; standalone rank would be lower.
- `suspended` (teachaid) caps near-term value regardless of TAM.

## The ranking

| # | Product | Market thesis | Possible future |
|---|---------|---------------|-----------------|
| 1 | spl-pay-per-suite | Metered compression on storage/egress COGS - every byte bills | Default codec behind x402 paywalls; risk is zstd incumbency + own pricing churn |
| 2 | agent-rider | "Okta for agents" is an emerging category with live deployment | Seat/verification network effects; identity becomes the moat |
| 3 | psi-persist (PERsiST) | Durable agent memory is a funded hot space; receipts add auditability | Clean-install memory layer sold per seat; GovCloud wedge |
| 4 | psi-interlink | A2A mesh timing is good; standards war (Google A2A) is both door and threat | Wire protocol for the lab's own products first, then open ring |
| 5 | cuni (protocol) | Exactness gate for all emitted code; enormous *if* adopted | Studio-led adoption; hardest distribution on this list |
| 6 | agenthq | Merchant HQ for agent commerce; value tracks the x402 economy itself | Dashboard + checkout become the lab's storefront |
| 7 | spl-model-pay | Rides total AI spend; 19%-cap is a legible pitch | Rate-card oracle every model call checks |
| 8 | lab-pass | Recurring seat/subscription rails; boring and billable | The lab's own billing backbone, then anyone's |
| 9 | mcp-host | MCP servers are hot *now*; thin moat, fast window | One `spl_<product>` tool per product while the window is open |
| 10 | warrant | Scoped delegation with receipts; overlaps rider story | Marketplace of warrants, or folds into rider |
| 11 | chamber | Sealed/confidential compute commands premium per deal | High-value B2B, slow sales cycles |
| 12 | conductor | Agent task orchestration with digest receipts; crowded space | Wins only if receipts become the standard |
| 13 | gitdepot-hub | Team blob storage; competes with S3/R2 on price and receipts | Niche: agent-workflow artifacts with audit trail |
| 14 | tollkeeper | Metering middleware (toll shelf, flat prices) | Feature, not product; lives inside other checkouts |
| 15 | awlpay | Multi-rail payment challenge (x402/mpp/ACP); depends on rail deals | Value follows Stripe enrollment + Solana volume |
| 16 | lab-sdk | Devtool wrapper; distribution play, not revenue | Free accelerant for the paid products |
| 17 | pcc (codec family) | The tech under spl-pay-per-suite; value is captured at the service layer | Keep as the engine; monetize via the hosted meter |
| 18 | pulsar | Binary host for encodes; niche tooling | Useful, small; bundle with PCC |
| 19 | trustream | Tiled stream codec; needs a killer ratio to matter | Bundle or benchmark-play |
| 20 | quikgater | Named face/gateway; unclear standalone value | Fold into suite or gateway story |
| 21 | gitdepot | Same family as hub; library vs service | Merge story with gitdepot-hub |
| 22 | agent-rider-quickstart | Onboarding funnel for rider, not a product | Keep free; measures funnel, not revenue |
| 23 | rider-api | Component of the rider story | Value rolls up to agent-rider |
| 24 | lab-identity | Component (Ed25519 issuer) of the same story | Value rolls up to agent-rider |
| 25 | lab-db | Schema package; infrastructure, not product | Supports rider; no standalone market |
| 26 | lab-dashboard | Internal ops surface (warrants/spend/lanes) | Internal tool; productize only if customers ask |
| 27 | spl-lab-calls | The Python half of lab API access; flat per-call fees, 402s via PaymentRequired | Becomes the Python SDK story as agent traffic grows; stdlib-only keeps it portable |
| 28 | cuni-parse | Micro-harness; proves the pattern, not the market | Demo-grade; value rolls up to CuNi |
| 29 | cuni (`@slidphi/cuni-silent-rules`) | Silent-error rules package: money-float, time-local, crypto-float | Feature of the CuNi story; big only inside it |
| 30 | cuni-api (`@slidphi/cuni-api`) | Same rules, board-facing import path with declared surface | Twin of #29: moves only with CuNi adoption |
| 31 | cuni-calls | Nine verbs, same names everywhere | API surface; value with adoption |
| 32 | exact-odds | Deterministic draw primitive | Component; used by proofs and games |
| 33 | usage-meter | Quota keys/counters library | Component of every metered product |
| 34 | persisted-registry | File-backed tool registry library | Infrastructure; no direct market |
| 35 | cuni-check | Rust arm: check verb | Value rolls up to CuNi protocol |
| 36 | cuni-translate | Rust arm: translate verb | Same as above |
| 37 | cuni-ingest | Rust arm: ingest verb | Same as above |
| 38 | cuni-audit | Rust arm: audit verb | Same as above |
| 39 | cuni-money | Rust arm: money verb | Same as above |
| 40 | cuni-time | Rust arm: time verb | Same as above |
| 41 | cuni-chain | Rust arm: chain verb | Same as above |
| 42 | cuni-ship | Rust arm: ship verb | Same as above |
| 43 | cuni-parity | Rust arm: parity verb | Same as above |
| 44 | arp (ArP protocol) | Thirteen-layer ACP map; framework, early | Value if ACP becomes the house standard |
| 45 | arn (ArN network) | Schema gate + accounting; framework, early | Value if ArN becomes the house standard |
| 46 | teachaid | Big edtech TAM but product is **suspended** | Unsuspend with a pilot school or park it |
| 47 | phi-rest | Explicitly a toy, not a priced product | Keep as pattern library; do not monetize |
| 48 | trugame-v0.4 | Demo engine, no SKU by decision | Demo-only unless an engine-seat SKU is cut |
| 49 | slid-phi / site | The repo + storefront itself, not a SKU | Distribution surface for everything above |

## Tier notes

**Tier 1 (1-6): venture-scale if execution lands.** Compression
metering, agent identity, agent memory, A2A mesh, code exactness, and
agent-commerce checkout are all real, funded categories. The lab's
edge is that each already runs here - receipts, charters, meters,
proofs - not slideware. The risk is distribution, not technology:
zstd, Okta-for-agents startups, Mem0-style memory shops, and Google
all want the same ground.

**Tier 2 (7-18): real businesses, smaller ceilings.** Billing rails,
MCP hosting, delegation marketplaces, sealed compute, orchestration
with receipts, and team blob storage all charge money today. Most
cap out as features of a bigger platform - which is fine if the lab
owns that platform.

**Tier 3 (19-45): components.** Individually worth little; together
they *are* the lab's moat. Do not spin them out; do not sunset them
casually either - cuni-calls' nine verbs and the tollkeeper shelf
are exactly the kind of boring consistency competitors won't replicate.

**Tier 4 (46-49): deliberately not businesses.** Teachaid is
suspended by decision; phi-rest and trugame are toys/demos by
decision; the site is the store. Their value is option value and
distribution - respect the decisions behind them.

## What would change this ranking

- A signed enterprise pilot for PERsiST or the audit trail moves
  either to #1 (paid proof beats thesis).
- Agent-rider seat revenue or a verification partnership moves it
  past compression.
- CuNi Studio usage (not stars - *runs*) is the only metric that
  moves CuNi up; everything else about it is vanity.
- If x402 commerce stalls lab-wide, agenthq, awlpay, and lab-pass
  all drop two tiers together - they share one engine.
