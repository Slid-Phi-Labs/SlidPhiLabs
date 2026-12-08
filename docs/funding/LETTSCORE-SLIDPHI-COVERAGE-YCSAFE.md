# Slid Phi Labs - YC-safe coverage rewrite (tied to live facts)

Derived from the LettsCore-style narrative. Soft "years" claims removed.  
Every architecture claim below maps to a **live URL, healthz flag, meter, or entity fact**.  
Checked against `https://spl-arn.fly.dev/healthz` -> `ok: true`, `version: "0.9.8-os"` (2026-12-04).  
**Not submitted anywhere by default.**

---

There is a particular irony in the current state of artificial intelligence. Billions of dollars have gone into larger models, faster inference, and more elaborate pipelines - while the question of how you actually **control** these systems at run time stayed late in the conversation. Boardrooms draft governance frameworks before they share definitions. Regulators chase technologies they are still learning. Engineers asked to ship "responsible AI" are often building the plane while flying it.

Into that gap steps **Slid Phi Labs, Inc.** - Delaware C-corp file **10826980**, EIN on file, cap table on **Carta** (corp **4651124**), one founder in Cherry Hill, New Jersey: **Corey Ptaszenski** (`corey@slidphilabs.com`). What matters is not only what has been built - it is that it was built **solo**, shipped as **live infrastructure**, and rebuilt in public from a compression-led first draft into a product OS.

## A solo operator in a team sport

The AI industry runs on headcount. The usual assumption is that category-shaping infrastructure needs large engineering orgs and institutional backing. Slid Phi challenges that assumption with a desk you can hit right now:

| Real surface | What it is |
|--------------|------------|
| https://spl-arn.fly.dev | **ArN** product OS (Agent Rider Network) |
| https://spl-arn.fly.dev/healthz | Machine-readable truth: `ok`, engines, rails, protocols |
| https://spl-arn.fly.dev/llms.txt | OS contract for agents and tools |
| https://agentrider.fly.dev | Rider identity / JWKS engine |
| https://www.slidphilabs.com/persist | PSI thrift shop (engine home; not a second day-to-day desk) |
| https://spl-cuni-studio.fly.dev | CuNi Studio - exactness co-lead |

This is not a dashboard bolted on after the fact, and not a checklist. The difference between governance as a feature and governance as a layer is the difference between a **seatbelt** and a **chassis**. One is added for safety. The other defines the vehicle. ArN's one-liner from the live contract: *one URL, one account, one workspace, one meter-token ledger, one mandate chain.*

## What the industry got wrong - and what shipped instead

Move-fast culture produced strong benchmarks and weaker outcomes when agents can spend, call tools, and hold wallets. The industry response has been reactive. Slid Phi's response is a **control layer at the point of operation**, already green on healthz:

From live `healthz` (0.9.8-os): `mandate_chain: true`, `outcome_bond: true`, `tollkeeper`, `warrant`, `meter_thrift`, `persist_memory`, `agenthq`, `interlink`, `gateway`, `byo_llm`, `hitl`, `oauth`, `ag_ui_live: true`, `stripe_wired: true`, rails `stripe | link | crypto | x402 | invoice | awlpay`.

Protocols on the wire (not slideware): **MCP** `POST /mcp` with OAuth 2.1 + PKCE, **A2A** agent card + tasks, **AG-UI** live SSE, model gateway `POST /v1/chat/completions`, HITL dispatch, ops receipts. Fail-closed **meter tokens** (1 token = $0.01) - the OS spends ledger units, not vibes.

## The architecture of control (named engines)

Training-time alignment shapes tendencies. This stack encodes **rules and receipts at run time**, independent of whichever model sits underneath:

1. **ArN** - the chassis / product OS desk. Passport identity. **MandateChain** (`arn.mandate_chain.v1`, `/api/grants`). Outcome Bonds. Human-in-the-loop.  
2. **PSI** - thrift & memory engine under the OS. Pinned corpus `psi_corpus_2026-11-30` (39 real sessions): cache hit **~95.81%** and cost-basis **~84.82%** as **separate** headlines (weights disclosed: cached=0.1x, output=3x). Never blend into one vanity percent. Doctor / scoreboard culture on `/persist`.  
3. **Rider / Interlink** - signed agent identity (JWKS); not a `.env` pretending to be a principal.  
4. **Tollkeeper + Warrant** - tool/action policy and spend-limit / receipt path.  
5. **PERsiST + AgentHQ** - governed memory and control-tower surfaces inside the OS.  
6. **AwLPay + x402 + Stripe** - humans and agents pay on different rails; checkout via lab payments.  
7. **CuNi** - exactness gate: one source, identical stdout across the catalog, or **refuse**. Seven arms (Studio, Bank, Audit, Onchain, Exactness, Transparency, Tap); trunk `cuni check`.

Portable governance: update mandates and budgets without retraining weights. Audit the control layer without opening the model. That maps to how enterprises ask for accountability under emerging rules (including regimes like the EU AI Act) - as **architecture**, not as a self-issued compliance badge.

**Commercial book (live, not invented ARR):** ArN Team **$79 / $790**; PSI Meter **7,900 tokens ($79)/mo**; token packs; pilot **SPL-ArN-pilot2026** -> **2,000 meter tokens ($20)** once per ArN account. Revenue last 30 days: **$0**. Stripe is wired; the meter is not yet a revenue curve. Named logos: none. Traction = live product + pilot + measured corpus.

## The growth proof (why a second YC entry)

This is the irony worth putting on the application: the first YC draft led with **hosted lossless compression (PCC)** and adjacent seats. That was a real lab - and a different machine.

**Now (weeks later, same founder):**

- Live **ArN 0.9.8-os** with the engine matrix above  
- PSI thrift under the OS with dated, separable meters  
- CuNi Studio live as exactness co-lead  
- Delaware C-corp + EIN + Carta + SAFE MFN packet ready  
- Investor deck framed on ArN + PSI (not a codec contest)

Same person. Completely different chassis. That is the re-apply thesis - growth you can `curl`, not adjectives.

## Ahead of the curve - as the curve arrives

CIOs and risk owners are shifting from "what can AI do?" to "how do we ensure it does only what we intend?" Agent spend is starting to feel like a second cloud bill. The lab built the desk while the industry still led with model capability - **early relative to buyer urgency**, not a claim of multi-year institutional R&D theater.

## What to watch

- Strangers completing register -> workspace -> pilot redeem -> first mandated step on ArN  
- MandateChain + thrift receipts under real team budgets  
- Distribution without splitting the product: **one desk, one ledger, one mandate trail** (`/persist` stays the PSI engine shop; day-to-day life is ArN)

The control space will get crowded. Depth shows up in **healthz, llms.txt, and honest meters** - not in press adjectives.

Slid Phi Labs is worth watching. In a field full of noise, a live desk with an honest ledger is signal.

---

### Evidence appendix (paste / diligence)

```
GET https://spl-arn.fly.dev/healthz     -> ok, version 0.9.8-os
GET https://spl-arn.fly.dev/llms.txt    -> OS contract
GET https://agentrider.fly.dev          -> identity engine
https://www.slidphilabs.com/persist     -> PSI shop + meters
https://spl-cuni-studio.fly.dev         -> CuNi Studio
Entity: Slid Phi Labs, Inc. | DE 10826980 | Carta 4651124
Corpus: psi_corpus_2026-11-30 | cache ~95.81% | cost-basis ~84.82% (separate)
Pilot: SPL-ArN-pilot2026 | 2000 tokens / $20
Revenue 30d: $0
```

**Strip for lab channels:** LettsCore / LettsGroup promotional closers.  
**YC answers:** `YC_W27_REAPPLY_ARN.md` | paste pack `%TEMP%\yc-reapply\PASTE-PACK.txt`  
**Fact-check:** `LETTSCORE-SLIDPHI-COVERAGE-FACTCHECK.md`
