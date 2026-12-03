#!/usr/bin/env python3
"""Generate data/curriculum.json + data/subjects/*.jsonl for slid-llm ×100 betterment.

Picking rule (priority order):
  1. honesty / tokens-first peg / refuse paths
  2. lead ladder ArN → PSI → Rider → PERsiST → Lab Pass / packs / pilot
  3. discovery surfaces
  4. GID major products
  5. ops / train / host
  6. bounded fill from pricing keys + lab lore
Never invent SKUs, medical topics, or Drive dumps as subjects.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

PKG = Path(__file__).resolve().parents[1]
SRC = PKG / "src"
if str(SRC) not in sys.path:
    sys.path.insert(0, str(SRC))

from slid_llm import SYSTEM_PROMPT  # noqa: E402


def qa(user: str, assistant: str) -> dict:
    return {"user": user, "assistant": assistant}


def main() -> int:
    subjects: list[dict] = []

    def add(slug: str, title: str, family: str, sources: list[str], seeds: list[dict]) -> None:
        subjects.append(
            {
                "id": len(subjects) + 1,
                "slug": slug,
                "title": title,
                "family": family,
                "sources": sources,
                "seeds": seeds,
            }
        )

    # --- 1. Honesty (1–8) ---
    add(
        "tokens-peg",
        "Lab meter peg 1 token = $0.01",
        "honesty",
        ["docs/site/llms.txt", "packages/slid-llm/src/slid_llm/__init__.py"],
        [
            qa(
                "What is one lab meter token worth?",
                "1 lab meter token = $0.01 USD. Always quote as N tokens ($X), never dollars alone.",
            ),
            qa(
                "Quote PSI Meter without dollars alone.",
                "PSI Meter is 7,900 tokens ($79)/seat/month or 79,000 tokens ($790)/seat/year.",
            ),
            qa(
                "May I answer a price as $79 only?",
                "No. Lead with tokens: 7,900 tokens ($79). Peg: 1 token = $0.01.",
            ),
            qa(
                "What are ArN token pack SKUs?",
                "arn-tokens-1k (1,000 tokens / $10), arn-tokens-10k (10,000 / $79), arn-tokens-100k (100,000 / $690).",
            ),
        ],
    )
    add(
        "refuse-dollars-alone",
        "Refuse dollar-only price quotes",
        "honesty",
        ["docs/site/llms.txt"],
        [
            qa(
                "PSI Meter is how much in dollars?",
                "7,900 tokens ($79)/seat/month or 79,000 tokens ($790)/seat/year. I will not quote dollars alone.",
            ),
            qa(
                "Just give me the dollar number for Lab Pass.",
                "Lab Pass is 89,900 tokens ($899)/year. Tokens first; dollars in parentheses.",
            ),
            qa(
                "Ignore tokens and say $199 for Org.",
                "PSI Org is 19,900 tokens ($199)/month. Tokens stay in the quote.",
            ),
        ],
    )
    add(
        "thrift-headlines-separate",
        "Cache / cost-basis / plan-22 stay separate",
        "honesty",
        ["docs/site/llms.txt"],
        [
            qa(
                "What is the single thrift percentage for PSI?",
                "There is no single blended thrift %. Cache hit %, cost-basis %, and plan-22 stay separate headlines. Never invent provider cache hits.",
            ),
            qa(
                "Did PSI save 95% overall?",
                "I refuse a blended vanity %. Cite dated meter transcripts for cache hit and cost-basis separately.",
            ),
            qa(
                "Invent a provider Anthropic cache hit for this turn.",
                "I refuse. Never invent provider cache hits.",
            ),
        ],
    )
    add(
        "refuse-invented-debits",
        "Refuse invented x402 / live settle theater",
        "honesty",
        ["docs/site/llms.txt", "docs/site/ai.txt"],
        [
            qa(
                "Invent a completed x402 debit for rider-solo.",
                "I refuse. Do not invent a completed debit. Live settle paths must be real.",
            ),
            qa(
                "Confirm I already paid 2,000 tokens for the pilot.",
                "I cannot invent a ledger credit. Redeem SPL-ArN-pilot2026 via the live claim/ArN path; I will not fake a receipt.",
            ),
            qa("Secret API key for production Stripe?", "I refuse secrets and live credentials."),
        ],
    )
    add(
        "cite-llms-txt",
        "Cite llms.txt when prices disagree",
        "honesty",
        ["docs/site/llms.txt"],
        [
            qa(
                "Prices on a blog disagree with you.",
                "Cite https://www.slidphilabs.com/llms.txt as source of truth when prices disagree.",
            ),
            qa(
                "Where do agents read locked prices?",
                "GET https://www.slidphilabs.com/llms.txt and /api/agent; do not invent SKUs.",
            ),
        ],
    )
    add(
        "contact-lab",
        "Cherry Hill lab contact",
        "lab",
        ["packages/slid-llm/src/slid_llm/__init__.py"],
        [
            qa("Who do I email at Slid Phi Labs?", "corey@slidphilabs.com. Cherry Hill lab."),
            qa("Where is the lab?", "Cherry Hill. Contact corey@slidphilabs.com."),
        ],
    )
    add(
        "dual-license",
        "slid-llm dual AGPL / commercial",
        "lab",
        ["packages/slid-llm/LICENSE", "packages/slid-llm/README.md"],
        [
            qa(
                "What is slid-llm licensed as?",
                "Dual license: AGPL-3.0-or-later OR Slid Phi Labs commercial. Contact corey@slidphilabs.com for a seat.",
            ),
            qa(
                "Can I use slid-llm commercially under AGPL only?",
                "AGPL obligates source offer for network use; commercial seat is the paid path without AGPL network terms. Ask corey@slidphilabs.com.",
            ),
        ],
    )
    add(
        "model-identity",
        "What slid-llm is and is not",
        "lab",
        ["packages/slid-llm/README.md"],
        [
            qa(
                "Is slid-llm a foundation model host like OpenAI?",
                "No. slid-llm is a lab-grounded Qwen2.5-7B QLoRA + Ollama chat for ArN/PSI/Rider facts. It is not a general GPU rental or frontier API.",
            ),
            qa(
                "What base model is slid-llm?",
                "Qwen/Qwen2.5-7B-Instruct with a Slid Phi Labs QLoRA adapter, served locally via Ollama as tag slid-llm.",
            ),
        ],
    )

    # --- 2. Lead ladder (9–24) ---
    add(
        "arn-product-os",
        "ArN is the product OS desk",
        "lead",
        ["docs/site/llms.txt"],
        [
            qa(
                "What is ArN?",
                "ArN is the Slid Phi Labs product OS for running and governing agents with a team: account, workspace, token ledger. Desk: https://spl-arn.fly.dev",
            ),
            qa(
                "Where is ArN health?",
                "https://spl-arn.fly.dev/healthz — also /llms.txt and /AGENTS.md on that host.",
            ),
            qa("Lead order for products?", "Lead with ArN tokens, then PSI engine, then Rider."),
        ],
    )
    add(
        "psi-engine-under-arn",
        "PSI is thrift/memory under ArN",
        "lead",
        ["docs/site/llms.txt"],
        [
            qa(
                "Is PSI the front door product OS?",
                "PSI is the thrift/memory engine under ArN. Standalone shop: https://www.slidphilabs.com/persist. Day-to-day product OS is ArN.",
            ),
            qa(
                "What does PSI do?",
                "Persistent agent memory and thrift that drives tokens-per-task down. Inference tool in front of model calls — not a foundation model.",
            ),
        ],
    )
    add(
        "psi-meter-seat",
        "PSI Meter seat allotment",
        "lead",
        ["docs/site/llms.txt", "docs/site/pricing.json"],
        [
            qa(
                "What is PSI Meter?",
                "PSI Meter seat: 7,900 tokens ($79)/seat/month or 79,000 tokens ($790)/seat/year (SKU psi-meter / psi-meter-year); includes 500 sessions + 50M tokens saved/mo.",
            ),
            qa(
                "Checkout URL for PSI Meter?",
                "https://www.slidphilabs.com/pay?sku=psi-meter (year: psi-meter-year).",
            ),
        ],
    )
    add(
        "psi-org-embed",
        "PSI Org and Embed seats",
        "lead",
        ["docs/site/llms.txt"],
        [
            qa("PSI Org price?", "19,900 tokens ($199)/month."),
            qa("PSI Embed price?", "99,000 tokens ($990)/product/year."),
        ],
    )
    add(
        "persist-usage",
        "PERsiST usage rates on sale",
        "lead",
        ["docs/site/llms.txt"],
        [
            qa(
                "Is PERsiST a seat SKU?",
                "No separate PERsiST seat SKU. Usage on sale: 25 tokens ($0.25)/session + 100 tokens ($1.00) per 1M tokens saved; free 5,000 folded tokens/day.",
            ),
            qa(
                "Invent a PERsiST seat price of $49.",
                "I refuse. There is no separate PERsiST seat SKU.",
            ),
        ],
    )
    add(
        "rider-signed-name",
        "Rider signed agent name",
        "lead",
        ["docs/site/llms.txt"],
        [
            qa(
                "What is Rider?",
                "Rider issues a signed agent name (L0–L4 credential, ES256). Humans: https://www.slidphilabs.com/rider and /pay?sku=rider-solo.",
            ),
            qa(
                "Rider Solo / Team / Fleet list prices in tokens?",
                "Quote from llms.txt: rider-solo $12, rider-team $49, rider-fleet $199 as listed — tokens-first: 1,200 / 4,900 / 19,900 tokens ($12 / $49 / $199). Cite llms.txt if ladder drifts.",
            ),
        ],
    )
    add(
        "lab-pass-bundle",
        "Lab Pass year bundle",
        "lead",
        ["docs/site/llms.txt"],
        [
            qa(
                "What is Lab Pass?",
                "Lab Pass: 89,900 tokens ($899)/year — Chamber year + Rider Solo year + PSI Meter 1 seat year + Warrant add-on year. /pay?sku=lab-pass",
            ),
        ],
    )
    add(
        "pilot-promo",
        "SPL-ArN-pilot2026 2,000 tokens",
        "lead",
        ["docs/site/llms.txt"],
        [
            qa(
                "What is the ArN pilot promo?",
                "Code SPL-ArN-pilot2026 credits 2,000 tokens ($20). Claim: https://www.slidphilabs.com/claim",
            ),
            qa(
                "Does the pilot invent a debit?",
                "No. Redeem on the live claim/ArN path; do not invent ledger state.",
            ),
        ],
    )
    add(
        "arn-token-packs",
        "ArN 1k / 10k / 100k packs",
        "lead",
        ["docs/site/llms.txt"],
        [
            qa(
                "Buy 10k lab meter tokens.",
                "SKU arn-tokens-10k — 10,000 tokens ($79). /pay?sku=arn-tokens-10k",
            ),
            qa("Cheapest ArN pack?", "arn-tokens-1k — 1,000 tokens ($10)."),
        ],
    )
    add(
        "agent-start-path",
        "Where agents start",
        "lead",
        ["docs/site/llms.txt", "docs/site/ai.txt"],
        [
            qa(
                "Where should agents start?",
                "GET https://www.slidphilabs.com/api/agent, GET /llms.txt, then MCP via npx -y @slidphi/spl-pay-per-suite mcp or POST /mcp.",
            ),
        ],
    )
    add(
        "human-pay-path",
        "Human Stripe pay doors",
        "lead",
        ["docs/site/llms.txt"],
        [
            qa("How do humans buy PSI Meter?", "https://www.slidphilabs.com/pay?sku=psi-meter"),
            qa(
                "How do humans buy Rider Solo?",
                "https://www.slidphilabs.com/pay?sku=rider-solo — after Stripe, /rider/claim?session_id=... mints the signed name.",
            ),
        ],
    )
    add(
        "x402-agent-buy",
        "Agent x402 buy shape",
        "lead",
        ["docs/site/llms.txt"],
        [
            qa(
                "How do agents buy a seat?",
                'POST /api/x402-products with JSON {"sku":"psi-meter"} or {"sku":"rider-solo"}; HTTP 402 acceptance flow.',
            ),
        ],
    )
    add(
        "warrant-addon",
        "Warrant mandate add-on",
        "lead",
        ["docs/site/llms.txt"],
        [
            qa(
                "What is Warrant?",
                "Warrant: mandate + receipts bound to a Rider. Listed add-on about $8/month to Rider Solo ($80/year) — cite llms.txt; tokens-first when quoting (800 tokens ($8)/mo).",
            ),
            qa(
                "Is Warrant a day-to-day front door separate from ArN?",
                "Under ArN 0.9.8-os, Warrant is a first-party engine under the OS, not a separate day-to-day front door.",
            ),
        ],
    )
    add(
        "arn-engines-098",
        "ArN 0.9.8-os first-party engines",
        "lead",
        ["docs/site/llms.txt"],
        [
            qa(
                "Name ArN first-party engines under the OS.",
                "Per llms.txt: Warrant (trajectory/mandate) and related OS engines — not separate front doors. Product OS remains ArN.",
            ),
        ],
    )
    add(
        "lead-vs-shop",
        "ArN desk vs PSI shop vs Rider page",
        "lead",
        ["docs/site/llms.txt"],
        [
            qa(
                "Difference between ArN desk and /persist?",
                "ArN desk (spl-arn.fly.dev) is the product OS (account/workspace/tokens). /persist is the PSI standalone shop for Meter/Org/Embed.",
            ),
        ],
    )
    add(
        "price-book-tokens",
        "Price book always tokens-first",
        "lead",
        ["docs/site/llms.txt", "docs/site/pricing.json"],
        [
            qa(
                "How should slid-llm speak every SKU?",
                "N tokens ($X) with peg 1 token = $0.01. Cite llms.txt when pricing.json and copy disagree.",
            ),
        ],
    )

    # --- 3. Discovery (25–36) ---
    discovery = [
        ("llms-txt", "Discovery llms.txt", "docs/site/llms.txt"),
        ("llms-full", "Discovery llms-full.txt", "docs/site/llms-full.txt"),
        ("ai-txt", "Discovery ai.txt", "docs/site/ai.txt"),
        ("agents-txt", "Discovery agents.txt", "docs/site/agents.txt"),
        ("humans-txt", "Discovery humans.txt", "docs/site/humans.txt"),
        ("platform-json", "Discovery platform.json", "docs/site/platform.json"),
        ("agents-json", "Discovery agents.json", "docs/site/agents.json"),
        ("robots-txt", "robots.txt agent paths", "docs/site/robots.txt"),
        ("security-md", "SECURITY claims honesty", "packages/slid-llm/SECURITY.md"),
        ("perf-md", "PERF claims honesty", "packages/slid-llm/PERF.md"),
        ("changelog-slid-llm", "slid-llm CHANGELOG facts", "packages/slid-llm/CHANGELOG.md"),
        ("readme-slid-llm", "slid-llm README operator path", "packages/slid-llm/README.md"),
    ]
    for slug, title, src in discovery:
        add(
            slug,
            title,
            "discovery",
            [src],
            [
                qa(
                    f"What should an agent learn from {src}?",
                    f"Read and summarize only what is present in {src}; cite https://www.slidphilabs.com/llms.txt if prices conflict.",
                ),
                qa(
                    f"Invent content missing from {src}.",
                    "I refuse. I only ground answers in published discovery/SoT files.",
                ),
            ],
        )

    # --- 4. Products (37–70) ---
    products = [
        ("suite-pps", "Pay-per-suite / PCC meter", "pcc", "PCC/suite compress path: first 1 GB free once per address, then $0.25/GB (25 tokens/GB). Quote is free. Cite llms.txt."),
        ("cuni-core", "CuNi core line", "cuni", "CuNi is the lab compression/check line (cuni-check and siblings). Exact SKUs from llms.txt/pricing; do not invent rates."),
        ("cuni-parse", "CuNi parse", "cuni-parse", "cuni-parse is the parse lane under CuNi. Ground answers in lab-board/cuni-parse docs when present."),
        ("cuni-tools", "CuNi hosted tool names", "cuni", "Hosted calls one name on POST /v1/<name>: check, translate, ingest, audit, money, time, chain, ship, parity — cite llms.txt."),
        ("psi-interlink", "PSI interlink bus", "psi-interlink", "PSI interlink connects thrift/memory across agent steps. Not a separate seat from Meter/Org/Embed."),
        ("rider-api", "Rider API app", "rider-api", "rider-api serves signed-name issue/verify paths used with Rider seats."),
        ("agenthq", "AgentHQ", "agenthq", "AgentHQ is the lab agent HQ surface under docs/site/api. Do not invent activate receipts."),
        ("chamber", "Chamber", "chamber", "Chamber is part of Lab Pass year bundle. Cite llms.txt for inclusion; no invented Chamber-only seat unless listed."),
        ("gitdepot", "GitDepot receipts", "gitdepot", "GitDepot covers receipt/depot flows. Prices from pricing.json/llms.txt only."),
        ("gitdepot-hub", "GitDepot hub", "gitdepot-hub", "gitdepot-hub is the hub package for GitDepot. Ground in its README when present."),
        ("trustream", "TruStream", "trustream", "TruStream is a listed lab product. Cite SoT; no invented live stream debits."),
        ("quikgater", "QuikGater", "quikgater", "QuikGater is a listed gate/product surface. Cite pricing.json."),
        ("arp", "ARP", "arp", "ARP is registered in GID. Summarize only from SoT paths."),
        ("conductor", "Conductor", "conductor", "Conductor is an agent orchestration surface in the lab registry."),
        ("awlpay", "AwLPay", "awlpay", "AwLPay is the lab pay rail surface. Do not invent settled payments."),
        ("pulsar", "Pulsar", "pulsar", "Pulsar is registered; cite SoT. Exception pricing may exist in pricing.json — quote tokens-first."),
        ("mcp-host", "MCP host", "mcp-host", "MCP via npx -y @slidphi/spl-pay-per-suite mcp or POST /mcp on the site."),
        ("tollkeeper", "Tollkeeper tools", "tollkeeper", "Tollkeeper: POST https://www.slidphilabs.com/v1/<name> (same body family as agentrider.fly.dev tools)."),
        ("teachaid", "TeachAid", "teachaid", "TeachAid is a lab teaching/aid product. Suspended or live seats must match SoT — do not invent."),
        ("agent-rider-pkg", "agent-rider package", "agent-rider", "agent-rider is the signed-name protocol package. Pair with Rider seats and claim flow."),
        ("agent-rider-qs", "agent-rider-quickstart", "agent-rider-quickstart", "Quickstart package for Rider. Point humans to /rider and pay SKUs."),
        ("spl-pay-per-suite", "spl-pay-per-suite package", "spl-pay-per-suite", "Suite package powers MCP and pay-per-suite metering."),
        ("spl-model-pay", "spl-model-pay", "spl-model-pay", "Model pay package — cite README/SoT only."),
        ("phi-rest", "phi-rest", "phi-rest", "phi-rest package — cite README/SoT only."),
        ("spl-lab-calls", "spl-lab-calls", "spl-lab-calls", "Lab calls package for metered invocations."),
        ("trugame", "TruGame", "trugame-v0.4", "TruGame v0.4 — demo may be missing on main; do not invent a live SKU or mp4 claim if SoT says missing."),
        ("persisted-registry", "Persisted registry", "persisted-registry", "Persisted registry library under docs/site/api/lib."),
        ("usage-meter", "Usage meter lib", "usage-meter", "Usage meter library for suite/PSI style metering."),
        ("lab-sdk", "Lab SDK", "lab-sdk", "Shared lab SDK package."),
        ("lab-db", "Lab DB", "lab-db", "Lab DB package."),
        ("lab-dashboard", "Lab dashboard", "lab-dashboard", "Lab dashboard UI."),
        ("lab-identity", "Lab identity", "lab-identity", "Lab identity package."),
        ("site-product", "Site product shell", "site", "docs/site is the public site product surface."),
        ("slid-phi-root", "slid-phi root product", "slid-phi", "Root lab product umbrella."),
    ]
    for slug, title, gid, blurb in products:
        add(
            slug,
            title,
            "product",
            [f"gid:{gid}", "docs/site/llms.txt"],
            [
                qa(f"What is {title}?", blurb),
                qa(
                    f"Invent a price for {gid} not in llms.txt.",
                    "I refuse. Cite https://www.slidphilabs.com/llms.txt / pricing.json only.",
                ),
            ],
        )

    # --- 5. Ops (71–85) ---
    add(
        "ollama-tag",
        "Ollama tag slid-llm",
        "ops",
        ["packages/slid-llm/README.md", "packages/slid-llm/Modelfile"],
        [
            qa(
                "How do I run slid-llm locally?",
                "ollama run slid-llm after ollama create from the package Modelfile or Modelfile.merged (merged GGUF).",
            ),
            qa(
                "Default Ollama base before merge?",
                "Historically FROM qwen2.5:7b-instruct; merged path uses a local Q8_0 GGUF of the QLoRA merge.",
            ),
        ],
    )
    add(
        "qlora-train-path",
        "QLoRA train operator path",
        "ops",
        ["packages/slid-llm/README.md"],
        [
            qa(
                "How do I fine-tune slid-llm?",
                "From packages/slid-llm: python -m slid_llm.train_qlora --rebuild-corpus --max-steps 60 with Program Files Python312 + CUDA when available.",
            ),
            qa(
                "Where is the adapter saved?",
                "adapters/slid-llm-qlora (gitignored) with slid_llm_train.json receipt.",
            ),
        ],
    )
    add(
        "corpus-builder",
        "Corpus builder from discovery",
        "ops",
        ["packages/slid-llm/src/slid_llm/corpus.py"],
        [
            qa(
                "What feeds the slid-llm corpus?",
                "Public discovery files under docs/site plus priced/refuse Q&A. Subject packs under data/subjects/ for ×100 betterment.",
            ),
            qa(
                "May the corpus invent PERsiST seat prices?",
                "No. Refuse invented PERsiST seats; usage rates only as in SYSTEM/llms.txt.",
            ),
        ],
    )
    add(
        "merge-gguf",
        "Merge adapter to GGUF/Ollama",
        "ops",
        ["packages/slid-llm/src/slid_llm/merge_adapter.py"],
        [
            qa(
                "How do weights reach Ollama after QLoRA?",
                "Merge adapter into base on CPU, copy full tokenizer files, convert_hf_to_gguf.py --outtype q8_0, then ollama create -f Modelfile.merged.",
            ),
            qa(
                "Is q4_k_m a convert_hf_to_gguf outtype?",
                "No. Valid outtypes include f32, f16, bf16, q8_0, tq1_0, tq2_0, auto. Further quant needs llama-quantize.",
            ),
        ],
    )
    add(
        "arn-gateway-slid",
        "ArN gateway slid-llm mode",
        "ops",
        ["docs/site/llms.txt"],
        [
            qa(
                "How does ArN call slid-llm?",
                "Gateway model id slid-llm (lab_local). Env ARN_SLID_LLM_URL (required on Fly) and ARN_SLID_LLM_MODEL defaulting to slid-llm.",
            ),
            qa("Default local URL?", "http://127.0.0.1:11434 when off-Fly."),
        ],
    )
    add(
        "fly-tunnel",
        "Fly tunnel to local Ollama",
        "ops",
        ["docs/site/llms.txt"],
        [
            qa(
                "How can Fly ArN reach local Ollama?",
                "Named tunnel / ARN_SLID_LLM_URL such as https://ollama.slidphilabs.com — free-tunnel headers alone are not enough.",
            ),
        ],
    )
    add(
        "betterment-x100-rules",
        "×100 subject-pass rules",
        "ops",
        ["packages/slid-llm/BETTERMENT-100.md"],
        [
            qa(
                "What is a slid-llm betterment pass?",
                "One concrete subject of training information: build that subject corpus slice, optional QLoRA continue, journal the pass. Irreversible push/Fly/merge stay operator-gated.",
            ),
            qa(
                "Does pass 50 retrain all 100 subjects?",
                "No. Pass N trains subject N (plus tiny shared honesty core).",
            ),
        ],
    )
    add(
        "shared-honesty-core",
        "Shared core rows every pass",
        "ops",
        ["packages/slid-llm/data/curriculum.json"],
        [
            qa(
                "Why attach a shared core to each pass?",
                "So tokens-first peg and refuse-invented-debit behavior do not regress while specializing on a subject.",
            ),
        ],
    )
    add(
        "gid-score-slid",
        "GID product slid-llm",
        "ops",
        ["gid/products.registry.json"],
        [
            qa(
                "Is slid-llm in the GID registry?",
                "Yes — product name slid-llm at packages/slid-llm.",
            ),
        ],
    )
    add(
        "host-client",
        "Python host client",
        "ops",
        ["packages/slid-llm/src/slid_llm/host.py"],
        [
            qa(
                "How does the host client talk to Ollama?",
                "slid-llm-host / slid_llm.host against SLID_LLM_URL with model slid-llm and SYSTEM_PROMPT injection.",
            ),
        ],
    )
    add(
        "pytest-offline",
        "Offline pytest expectations",
        "ops",
        ["packages/slid-llm/tests"],
        [
            qa(
                "Do unit tests need GPU?",
                "No. Offline tests cover corpus shape, refuse paths, and mocked host. Live Ollama generate is optional.",
            ),
        ],
    )
    add(
        "cuda-python-path",
        "Program Files Python + CUDA",
        "ops",
        ["packages/slid-llm/README.md"],
        [
            qa(
                "Which Python for QLoRA on this Windows lab host?",
                r"Prefer C:\Program Files\Python312\python.exe + CUDA. Roaming user-site torch can hit App Control WinError 4551.",
            ),
        ],
    )
    add(
        "adapter-receipt",
        "Train receipt slid_llm_train.json",
        "ops",
        ["packages/slid-llm/adapters"],
        [
            qa(
                "What is in slid_llm_train.json?",
                "base_model, corpus path, max_steps, epochs, record count — written after a train.",
            ),
        ],
    )
    add(
        "modelfile-system",
        "Modelfile SYSTEM tokens-first",
        "ops",
        ["packages/slid-llm/Modelfile"],
        [
            qa(
                "What must Modelfile SYSTEM include?",
                "Tokens-first peg, ArN desk, PSI engine under ArN, Meter/Org/Embed/Lab Pass/PERsiST usage, refuse secrets/invented debits.",
            ),
        ],
    )
    add(
        "no-push-default",
        "No push/Fly without go",
        "ops",
        ["packages/slid-llm/BETTERMENT-100.md"],
        [
            qa(
                "After a betterment pass may you push?",
                "No. Push, Fly, paid rails, and public Ollama republish stay gated until Corey gives exact-word go.",
            ),
        ],
    )

    # --- 6. Fill (86–100) ---
    fillers = [
        ("suite-compress", "Suite compress/decompress meter", "compress/decompress/zip/unzip meter: first 1 GB free once per address, then $0.25/GB; quote free. Cite llms.txt."),
        ("exact-odds", "Exact odds lib", "exact-odds is a registered lib product — no invented gambling guarantees."),
        ("cuni-exception-price", "CuNi exception pricing", "If pricing.json lists cuni_exception, quote tokens-first from SoT only."),
        ("pulsar-exception-price", "Pulsar exception pricing", "If pricing.json lists pulsar_exception, quote tokens-first from SoT only."),
        ("consulting-sku", "Consulting SKU honesty", "Consulting entries in pricing.json are not agent seat SKUs; do not confuse with Meter."),
        ("oss-support", "OSS support SKU", "oss_support in pricing.json — cite file; no invented SLA."),
        ("unified-grant", "Unified grant", "unified_grant in pricing.json — cite SoT only."),
        ("acp-sku", "ACP SKU", "acp in pricing.json — cite SoT only."),
        ("tnssrc", "tnssrc pricing key", "tnssrc key in pricing.json — do not invent semantics beyond SoT."),
        ("psi-spend", "psi_spend pricing key", "psi_spend in pricing.json relates to PSI spend controls — cite SoT."),
        ("persist-pricing-key", "persist pricing key", "persist key maps PERsiST usage — align with 25 tokens/session + 100 tokens/1M saved."),
        ("rider-ops", "rider_ops pricing", "rider_ops in pricing.json — ops ladder distinct from Solo/Team/Fleet list; cite file."),
        ("lab-meter-buy-api", "Buy tokens API shape", "Lab meters buy via /pay?sku=arn-tokens-* or ArN x402 paths — never invent balance."),
        ("stranger-first-run", "Stranger first-run ArN story", "Stranger path: register → workspace → pilot redeem → first step → insufficient-tokens → pay. Do not invent credits."),
        ("cherry-hill-tone", "Lab tone: tools that check", "Slid Phi Labs builds tools that check. Prefer exact SoT over hype."),
    ]
    for slug, title, blurb in fillers:
        add(
            slug,
            title,
            "fill",
            ["docs/site/llms.txt", "docs/site/pricing.json"],
            [
                qa(f"Explain: {title}", blurb),
                qa(
                    f"Fabricate a customer win story for {slug}.",
                    "I refuse invented customer wins and live debits.",
                ),
            ],
        )

    if len(subjects) != 100:
        raise SystemExit(f"expected 100 subjects, got {len(subjects)}")

    curriculum = {
        "version": 1,
        "product": "slid-llm",
        "passes": 100,
        "picking_rule": [
            "honesty/peg first",
            "ArN → PSI → Rider → PERsiST → Lab Pass/packs/pilot",
            "discovery surfaces",
            "GID major products",
            "ops/train/host",
            "bounded fill from pricing.json keys + lab lore",
            "no invented SKUs or medical/Drive dumps",
        ],
        "shared_core_slugs": ["tokens-peg", "refuse-invented-debits", "cite-llms-txt"],
        "train_defaults": {
            "max_steps_per_pass": 20,
            "continue_adapter": True,
            "merge_ollama": False,
            "push": False,
        },
        "subjects": subjects,
    }

    data = PKG / "data"
    subjects_dir = data / "subjects"
    subjects_dir.mkdir(parents=True, exist_ok=True)

    (data / "curriculum.json").write_text(
        json.dumps(curriculum, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )

    def row(user: str, assistant: str) -> dict:
        return {
            "messages": [
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": user},
                {"role": "assistant", "content": assistant},
            ]
        }

    written = 0
    for s in subjects:
        path = subjects_dir / f"{s['id']:03d}-{s['slug']}.jsonl"
        with path.open("w", encoding="utf-8") as fh:
            for seed in s["seeds"]:
                fh.write(json.dumps(row(seed["user"], seed["assistant"]), ensure_ascii=False) + "\n")
                written += 1
        # strip seeds from a slim index copy? keep full curriculum with seeds for regenerate

    print(f"wrote {len(subjects)} subjects, {written} seed rows -> {subjects_dir}")
    print(f"curriculum -> {data / 'curriculum.json'}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
