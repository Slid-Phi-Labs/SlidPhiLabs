# slid-llm

## Public product guide (open to everyone)

The chat page on the website is a plain product guide. Anyone can use it right away: no sign-in,
no Agent Rider seat, no payment. It explains the lab's products (PCC: Mosaic first, then CuNi with
Chamber), prices and how to try them, and links to the right page.

Run it locally: `PYTHONPATH=src python3 -m slid_llm.server` (port 8080, or set `PORT`).

**Where answers come from.** A short set of hand-checked answers (`src/slid_llm/guide_data/faq.json`)
plus chunks of the site's own pages and `llms.txt` (`guide_data/pages.json`, rebuilt with
`python3 scripts/build_guide_knowledge.py`; text on the withdrawn benchmark total is filtered out).
Prices are checked against `docs/site/pricing.json` by the tests. Without a model, the guide shows the
best-matching hand-checked answer. With a model it writes a short reply from those facts, and the reply is
checked before it is shown (no withdrawn numbers, no promised savings on logs, no price that is not in the facts).

**Settings** (environment only; nothing reaches the browser):

| Variable | Default | What it does |
|----------|---------|--------------|
| `SLID_LLM_URL` | unset | Base address of any OpenAI-style chat endpoint. Unset means page-only answers. |
| `SLID_LLM_MODEL` / `SLID_LLM_API_KEY` | `slid-llm` / none | Model name and optional key. |
| `SLID_LLM_PER_IP_MINUTE` / `SLID_LLM_PER_IP_DAY` | 6 / 80 | Messages per visitor. |
| `SLID_LLM_DAILY_REQUESTS` / `SLID_LLM_DAILY_TOKENS` | 1500 / 900000 | Daily model budget for the whole site (UTC day). When spent, answers come from the pages only. |
| `SLID_LLM_ADMIN_TOKEN` | unset | Turns on `GET /api/usage` (Bearer token). Off when unset. |
| `SLID_LLM_TRUST_PROXY` | 1 | Use the last `X-Forwarded-For` entry as the visitor address. Where the hosting platform supplies `Fly-Client-IP`, that header is used instead. |

Messages are capped at 500 characters and request bodies at 8 KB. Tests: `PYTHONPATH=src python3 -m unittest discover -s tests -p "test_*.py"`.

The sections below describe the model itself (training and local Ollama host).


Slid Phi Labs own local LLM. Fine-tune a 7B instruct model with QLoRA on public lab discovery text, then chat through a local Ollama (or OpenAI-compatible) host.

**Product frame:** ArN is the product OS desk (`https://spl-arn.fly.dev`). **PSI** is the thrift/memory engine under ArN and the standalone shop at `/persist`. **CuNi** is the exactness co-lead. **Rider** / Warrant sit under ArN. This package is the lab's grounded chat model for that story.

## What it does

- Builds a chat corpus from `docs/site/llms.txt`, `ai.txt`, agents/humans surfaces, plus **locked-book** Q&A (Meter / Org / Embed / Lab Pass / PERsiST on sale / ArN packs / Rider / Warrant / pilot claim / thrift honesty / CuNi).
- Filters stale discovery chunks that still say PERsiST "not on sale", Meter `$25`, Org `$79`, Embed `$490`, or Lab Pass `$495`.
- QLoRA-trains `Qwen/Qwen2.5-7B-Instruct` on an RTX-class 12 GB GPU (4-bit).
- Serves via Ollama tag `slid-llm` or any `SLID_LLM_URL` OpenAI-compatible endpoint.
- Refuses empty prompts, invented PERsiST seat prices, fake x402 debits, invented cache/thrift %, invented Rider JWTs, and invented Warrant receipts.

## Locked prices (SoT) - tokens first

Peg: **1 ARN token = $0.01**. Always `N tokens ($X)`.

| Item | Tokens | $ |
|------|--------|---|
| PSI Meter | **7,900**/seat/mo | **79,000**/seat/yr | ($79) | ($790) |
| PSI Org | **19,900**/mo | ($199) |
| PSI Embed | **99,000**/product/yr | ($990) |
| Lab Pass | **89,900**/yr (Chamber + Rider Solo + Meter + Warrant) | ($899) |
| PERsiST | **25**/session + **100**/1M saved | ($0.25) | ($1) |
| ArN packs | **1,000** / **7,900** / **69,000** (`1k`/`10k`/`100k`) | ($10) | ($79) | ($690) |
| ArN Team | **7,900**/mo (`arn-team`) | ($79) |
| Rider Solo / Team / Fleet | **1,200** / **4,900** / **19,900**/mo | ($12) | ($49) | ($199) |
| Warrant add-on | **800**/mo on Solo (included Team/Fleet) | ($8) |
| ArN pilot | **2,000** via `SPL-ArN-pilot2026` | `/claim` | ($20) |

When discovery files disagree, cite `https://www.slidphilabs.com/llms.txt`. TEACHAiD is suspended.

## Install

```bash
cd packages/slid-llm
python -m pip install -e .
python -m pip install -e ".[train]"   # CUDA torch + peft/trl/bitsandbytes
```

Ollama should already have `qwen2.5:7b-instruct` (or pull it). Create the lab tag:

```bash
ollama create slid-llm -f Modelfile
```

Rebuild after SYSTEM_PROMPT / Modelfile edits.

## Usage

```bash
# rebuild corpus (writes data/corpus.jsonl - gitignored)
python -m slid_llm.corpus

# QLoRA (GPU)
python -m slid_llm.train_qlora --rebuild-corpus --max-steps 60

# chat through local host
python -m slid_llm.host "What does PSI Meter cost?"

# probe host
python -m slid_llm.host --health
```

Environment:

- `SLID_LLM_URL` - default `http://127.0.0.1:11434` (ArN Fly uses `ARN_SLID_LLM_URL`)
- `SLID_LLM_MODEL` - default `slid-llm`
- `SLID_LLM_BASE` - HuggingFace base id for train
- `SLID_LLM_HEADERS` / `ARN_SLID_LLM_HEADERS` - optional JSON or `Key: Value; ...` for tunnels

## ArN gateway

Model id `slid-llm` on Agent-Rider-Network. Set `ARN_SLID_LLM_URL` (required on Fly). Wake-only AWS GPU design: `Agent-Rider-Network/docs/SLID_LLM_AWS.md`. Thrift public harness: `Agent-Rider-Network/PUBLIC-HARNESS.md`. Pilot claim door: `https://www.slidphilabs.com/claim`.

## Testing

```bash
python -m pytest tests -q
python scripts/smoke_prices.py
```

Offline unit tests cover corpus shape, locked prices, refuse paths, Modelfile sync, and mocked host responses. Live generate against Ollama is optional.

## License

Dual-licensed AGPL-3.0-or-later OR Slid Phi Labs Commercial. See LICENSE and NOTICE.

## Time to first success (≤15 min)

1. Open `packages/slid-llm`.
2. `pip install -e .` then `pytest tests -q`.
3. Optional: `ollama create slid-llm -f Modelfile` and `python -m slid_llm.host "What does PSI Meter cost?"` - expect **7,900 tokens ($79)** / **79,000 tokens ($790)**.
