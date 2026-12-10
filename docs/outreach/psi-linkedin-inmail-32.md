# PSI LinkedIn InMail campaign - 32 targets (partially sent)

Status: **17 sent from this sheet; paused 2026-12-01** when Corey pivoted
to the associates cohort in
[PSI LinkedIn next 10 - associates and assistants](/C:/Users/ptasz/SlidPhiLabs/docs/outreach/psi-linkedin-next10-associates.md:1)
(10/10 sent there). Actual balance was 29 credits, not 32; Corey allocated
the 29-target subset below (A12/B9/B10 dropped).

Sent here: A1, A2, A5-A11, B1, B2, B4, B7, B8, C1, C2, C3 - each confirmed
in its LinkedIn thread. Not sent: A3/A4 (no reachable own Message path;
profile compose links belonged to other people), B3 (no compose link),
B5 (profile identity tokens not confirmed), B6 (not found under the
sheet's search strings), C4-C10 (paused by pivot, unsent). Balance after
this sheet's sends was 21; after the associates cohort it is **11**.
Machine log with thread URLs: `%TEMP%\linkedin_send_log.jsonl`.

Segments: 12 inference at big players | 10 independent AI developers |
10 swarm / agent-infrastructure companies.

## Pitch - state of truth (do not improvise past this)

**Historical note:** messages already sent used the SoT of that day. For any
**new** LinkedIn copy, use this block (tokens first; ArN desk framing).

Canonical source: `docs/site/pricing.json` + `llms.txt`. The 2026-11-26 glossary
(`docs/lab-ledger/development/psi-persist-glossary.md`) still quotes the
old $25/$79/$490 prices - **stale, do not quote it.**

- Lead desk: **ArN** (product OS + meter tokens). **PSI** is the thrift/memory
  engine under ArN (shop `/persist`). Do not pitch Rider-only as the day desk.
- **PSI Meter** is a per-model-call **spend log for agents** (usage-line
  meter + token-economy rules + quarterly audits). It is not PERsiST
  (the memory product); do not conflate them.
- Free tier: 1 seat | 10,000 calls/month | 7-day retention.
  **First audit free.**
- Paid (tokens first, peg 1 = $0.01): PSI Meter **7,900 tokens ($79)/seat/mo**
  or **79,000 ($790)/yr** | PSI Org **19,900 ($199)/mo** | PSI Embed
  **99,000 ($990)/product/yr**.
- **No savings-% claims in copy** unless cite-only with basis. The "-83%" /
  thrift-peak figures are measured pins under stated assumptions - not
  every empty workspace. Pitch visibility (what each call/agent/customer
  cost), not promised savings.
- Proof point that is on file: measured basis in pricing.json - 5
  sessions, 787.7M in / 6.35M out, Oct 2026, ~94% cached share. Use
  only if asked, with that basis attached.
- Pilot soft CTA when useful: slidphilabs.com/claim | `SPL-ArN-pilot2026`
  | 2,000 tokens ($20).

## Segment A - inference at big players (12)

Verify identity/title on LinkedIn against the source before spending a
credit. No LinkedIn URLs are asserted anywhere in this sheet - search
strings only.

| # | Name | Title / company | Source | PSI angle | LinkedIn search |
|---|---|---|---|---|---|
| A1 | Bryan Catanzaro | VP Applied Deep Learning Research, NVIDIA | [NVIDIA Blog author page](https://blogs.nvidia.com/blog/author/bcatanzaro/) | Nemotron/applied DL serving cost per call | `"Bryan Catanzaro" NVIDIA` |
| A2 | Jonathan Ross | Chief Software Architect, NVIDIA (Groq founder; joined NVIDIA Dec 2025 in Groq licensing deal) | [AI People Directory, verified 2026-11-30](https://theworldofai.org/ai-ecosystem/ecosystem-entities-market-and-operations/f7095a88/) | Deterministic inference + GPU/LPU cost accounting | `"Jonathan Ross" NVIDIA Groq` |
| A3 | Amin Vahdat | Chief Technologist for AI Infrastructure, Google (ex VP/GM ML, Systems & Cloud AI) | [TechCrunch, 2025-12-10](https://techcrunch.com/2025/12/10/googles-answer-to-the-ai-arms-race-promote-the-guy-behind-its-data-center-tech/) | TPU fleet spend visibility at Google scale | `"Amin Vahdat" Google` |
| A4 | Rani Borkar | President, Azure Hardware Systems & Infrastructure, Microsoft | [Microsoft Azure Blog author page](https://azure.microsoft.com/en-us/blog/author/rani-borkar/) | "Intelligence per watt/dollar/byte" - her framing; meter is the dollar leg | `"Rani Borkar" Microsoft Azure` |
| A5 | Rahul Patil | CTO, Anthropic | [Anthropic announcement](https://www.anthropic.com/news/rahul-patil-joins-anthropic) | Provider-side per-customer inference spend | `"Rahul Patil" Anthropic` |
| A6 | Uday Ruddarraju | Head of Compute & Infrastructure, OpenAI | [PYMNTS, 2026](https://www.pymnts.com/news/artificial-intelligence/2026/openai-expands-uday-ruddarrajus-role-to-head-compute-and-infrastructure-units/) | Stargate-scale compute cost attribution | `"Uday Ruddarraju" OpenAI` |
| A7 | Santosh Janardhan | Head of Infrastructure, Meta (stepping down early 2027; Dave Brown succeeding - send soon or retarget Brown) | [MarketSpeaker/Bloomberg report](https://marketspeaker.com/meta-dave-brown-santosh-janardhan-ai-infrastructure/) | Agent-query growth breaking infra assumptions | `"Santosh Janardhan" Meta` |
| A8 | Swami Sivasubramanian | VP AI & Data, AWS | [AWS company profile, 2026](https://www.thecodew.com/p/aws-company-profile-2026-cloud-market.html) | Bedrock per-call spend log for agent builders | `"Swami Sivasubramanian" AWS` |
| A9 | Lin Qiao | Co-founder & CEO, Fireworks AI | [Fireworks exec directory](https://websets.exa.ai/websets/directory/fireworks-ai-executives) | Hosted inference margin per customer/model | `"Lin Qiao" Fireworks AI` |
| A10 | Vipul Ved Prakash | Co-founder & CEO, Together AI | [Together AI profile](https://aiwiki.ai/wiki/together_ai) | Open-model serving cost per tenant | `"Vipul Ved Prakash" Together AI` |
| A11 | Andrew Feldman | Co-founder & CEO, Cerebras | [Cerebras registry entry](https://registry.alpha.ac/companies/cerebras-systems-inc) | Wafer-scale inference economics | `"Andrew Feldman" Cerebras` |
| A12 | Simon Edwards | CEO, Groq - **uncertain:** one source says CFO->CEO after NVIDIA deal, another says Adam Winter is CEO since late 2025. Verify current Groq CEO on LinkedIn/company page before sending; retarget if needed | [Daily AI Brief](https://dailyaibrief.com/news/nvidia-licenses-groq-ai-chip-technology-20b-deal-oktbknIy) vs [Hokai Groq profile](https://hokai.io/hub/companies/groq) | GroqCloud post-deal inference cost story | `"Simon Edwards" Groq` / `"Adam Winter" Groq` |

## Segment B - independent AI developers (10)

Recovered verbatim from the prior session's completed subagent result
(all 10 from `solo-builders-100.md`; web-verified Nov 2026 by that
agent; no LinkedIn URLs asserted). Arvid Kahl was dropped there:
Podscan acquired by Audiohook (Sep 2026), no longer independent.

| # | Name | Product | Public profile / source | PSI fit | Hook | LinkedIn search |
|---|---|---|---|---|---|---|
| B1 | Yasser Elsaid | Chatbase - customer-facing AI agents, ~$10M ARR bootstrapped | [x.com/yasser_elsaid_](https://x.com/yasser_elsaid_); Stripe customer story | Per-customer agent calls = direct COGS metering | Solo-founded, no investors - margin per resolved ticket is the business | `"Yasser Elsaid" Chatbase` |
| B2 | John Rush | SEObot, Unicorn Platform, 20+ AI tools, zero employees | [x.com/johnrushx](https://x.com/johnrushx); johnrush.me | Portfolio-wide agent spend, one operator | Agents run support/content/PM for him - who meters the agents? | `"John Rush" Unicorn Platform SEObot` |
| B3 | Tony Dinh | TypingMind - multi-model LLM front-end + Team tier | [x.com/tdinh_me](https://x.com/tdinh_me); Indie Hackers | Multi-provider call tagging for teams | Built v1 in 7 days in 2023; ex-Zendesk engineer | `"Tony Dinh" TypingMind` |
| B4 | Bhanu Teja P. | SiteGPT - support chatbots trained on site content | [x.com/pbteja1998](https://x.com/pbteja1998); Starter Story | Per-site chatbot volume vs. plan pricing | Started as support bot for his prior product Feather (sold) | `"Bhanu Teja" SiteGPT` |
| B5 | Alex Finn | Creator Buddy; OpenClaw agent experiments | [x.com/AlexFinn](https://x.com/AlexFinn); IndieMakerList | Always-on agents, uncontrolled session spend | Ex-MongoDB team lead; builds without writing code himself | `"Alex Finn" Creator Buddy MongoDB` |
| B6 | Thibault (Tibo) Louis-Lucas | Revid - AI short-form video, ~4-person team | [x.com/tibo_maker](https://x.com/tibo_maker); revid.ai/about | Video + LLM generation costs at scale | Sold Tweet Hunter/Taplio to lempire; bought and pivoted Typeframe into Revid | `"Thibault Louis-Lucas" Revid` |
| B7 | Daniel Nguyen | BoltAI - native macOS multi-model client, solo | [x.com/daniel_nguyen0](https://x.com/daniel_nguyen0); Indie Hackers | User-side multi-model spend visibility (BYOK) | Weekend build after 3 failed products; Ho Chi Minh City based | `"Daniel Nguyen" BoltAI` |
| B8 | David Bressler | Formula Bot -> Better Analyst, AI data platform, solo | [x.com/bresslertweets](https://x.com/bresslertweets); n8n case study | OpenAI API costs behind a no-code stack | Non-coder; built on Bubble during paternity leave, 2022 | `"David Bressler" Formula Bot` |
| B9 | Pieter Levels | PhotoAI - solo | [x.com/levelsio](https://x.com/levelsio); levels.io | Model costs reportedly ~40% of revenue | Runs it as one PHP file; builds with Claude Code on prod | `"Pieter Levels" PhotoAI Nomad List` |
| B10 | Danny Postma | HeadshotPro - AI headshots, solo from Bali | [x.com/dannypostma](https://x.com/dannypostma); HeadshotPro about | Per-generation inference cost vs. one-time pricing | Sold Headlime (GPT-3 copy tool) before HeadshotPro | `"Danny Postma" HeadshotPro` |

Rows B9-B10 are image-inference heavy: pitch per-call dollar tagging,
not token-cache savings.

## Segment C - swarm / agent-infrastructure companies (10)

One named leader per company. Mem0/Zep/Letta are agent-memory -
adjacent to PERsiST, so pitch PSI Meter (spend log), never memory;
note the competitor flag before sending.

| # | Name | Title / company | Source | PSI angle | LinkedIn search |
|---|---|---|---|---|---|
| C1 | Harrison Chase | Co-founder & CEO, LangChain | [AI Stack Current, 2026](https://www.aistackcurrent.com/companies/langchain/) | Every LangGraph run = a spend trail LangSmith users already watch | `"Harrison Chase" LangChain` |
| C2 | Jerry Liu | Co-founder & CEO, LlamaIndex | [Forge LlamaIndex profile](https://forgeglobal.com/llamaindex-ai_stock/) | Agent/RAG call cost per query and tenant | `"Jerry Liu" LlamaIndex` |
| C3 | Joao Moura | Founder & CEO, CrewAI | [Insight Partners story](https://www.insightpartners.com/ideas/crewai-scaleup-ai-story/) | Per-crew / per-agent execution cost at 1.4B+ executions | `"Joao Moura" CrewAI` |
| C4 | Sam Bhagwat | Founder & CEO, Mastra | [Mastra blog](https://mastra.ai/blog/introducing-custom-benchmarks) | TypeScript agent framework: per-workflow metering | `"Sam Bhagwat" Mastra` |
| C5 | Charles Packer | Co-founder & CEO, Letta | [Anchor Terminal profile](https://www.anchorterminal.com/people/charles-packer/) | Stateful agents run long - session spend visibility. *Memory-adjacent: Meter only* | `"Charles Packer" Letta` |
| C6 | Taranjeet Singh | Co-founder & CEO, Mem0 | [Wellfound Mem0 people](https://wellfound.com/company/mem0/people) | Memory calls are model calls too - tag them. *Memory-adjacent: Meter only* | `"Taranjeet Singh" Mem0` |
| C7 | Daniel Chalef | Founder & CEO, Zep | [Harness Hub profile](https://www.harness-hub.org/people/daniel-chalef) | Graphiti/temporal-KG ingestion call costs. *Memory-adjacent: Meter only* | `"Daniel Chalef" Zep` |
| C8 | Russ d'Sa | CEO, LiveKit | [AI Market Watch LiveKit profile](https://www.ai-market-watch.com/company/livekit) | Real-time voice/video agents: per-minute model spend | `"Russ d'Sa" LiveKit` |
| C9 | Vasek Mlejnsky | Co-founder & CEO, E2B | [Business Wire, 2026-11-05](https://www.businesswire.com/news/home/20261105034133/en/E2B-Which-Gives-AI-Agents-Their-Own-Cloud-Computers-Passes-%24120-Million-in-Annualized-Run-Rate-With-100-Inbound) | Sandbox + model spend per agent computer | `"Vasek Mlejnsky" E2B` |
| C10 | Soham Ganatra | Co-founder & CEO, Composio | [Harness Hub profile, verified 2026-10-29](https://www.harness-hub.org/people/soham-ganatra) | Tool-call layer sees every action - natural spend-tagging point | `"Soham Ganatra" Composio` |

## Draft InMail copy (for Corey review - not sent)

Keep each under ~100 words. Replace `<hook>` with the row's hook/angle.
No savings percentages. One ask: the free first audit.

### A - inference leaders

Subject: What does one served call actually cost you?

> Hi <first name> - <hook>. I run Slid Phi Labs; we built PSI Meter, a
> per-model-call spend log for agents: every call tagged by agent,
> customer, and model, so inference cost stops being one monthly blur.
> First audit is free - send us a month of call volume (or run the free
> seat: 10k calls/mo) and we'll hand back the breakdown. Worth a look?
> - Corey, Slid Phi Labs

### B - independent developers

Subject: Who meters your agents?

> Hi <first name> - <hook>. Solo economics question: do you know what
> one <product unit: resolved ticket / generated video / user> costs
> you in model calls? PSI Meter logs spend per call/agent/customer so
> that number is always on screen. Free seat covers 10k calls/mo, and
> the first audit is on us. Want me to run yours? - Corey, Slid Phi
> Labs

### C - swarm / agent-infrastructure

Subject: Per-agent spend, as a layer your users can see

> Hi <first name> - <hook>. Multi-agent runs multiply model calls, and
> most teams can't say which agent or workflow burned the budget. PSI
> Meter is a per-call spend log built for exactly that shape. Open to
> a partnership/Embed conversation, or start with a free audit of your
> own dogfood traffic? - Corey, Slid Phi Labs

## Pre-send checklist (all must pass)

1. Corey approves this target list and the copy above (explicit go).
2. Confirm LinkedIn account, Sales Navigator access, and the actual
   InMail credit balance in the signed-in browser (32 is unverified).
3. For each row: open the LinkedIn search string, match the person
   against the cited source (photo, current title, company). If title
   moved (watch A2, A7, A12), retarget or drop - do not guess.
4. Personalize `<hook>` per row; never send the template bare.
5. Pace sends; log each send back into this file (date, row, status).
6. Update the lab-ledger PSI b2b file the same session as any reply.

## Uncertainties carried openly

- A12 Groq CEO: sources conflict (Simon Edwards vs Adam Winter).
- A7 Meta: Santosh Janardhan is outgoing (early 2027); Dave Brown is
  the successor - A/B choice for Corey.
- All titles are web-source dated as cited; LinkedIn is the final
  check at send time, per checklist item 3.
- Segment B verification was done by the prior session's subagent
  (Nov 2026 sources); spot-check before sending.

