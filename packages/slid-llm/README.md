# slid-llm

Slid Phi Labs own local LLM. Fine-tune a 7B instruct model with QLoRA on public lab discovery text, then chat through a local Ollama (or OpenAI-compatible) host.

**Product frame:** ArN is the product OS desk (`https://spl-arn.fly.dev`). **PSI** is the thrift/memory engine under ArN and the standalone shop at `/persist`. This package is the lab’s grounded chat model for that story.

## What it does

- Builds a chat corpus from `docs/site/llms.txt`, `ai.txt`, agents/humans surfaces, plus **locked-book** Q&A (Meter / Org / Embed / Lab Pass / PERsiST on sale / ArN pilot / thrift honesty).
- Filters stale discovery chunks that still say PERsiST “not on sale” or Meter `$25`.
- QLoRA-trains `Qwen/Qwen2.5-7B-Instruct` on an RTX-class 12 GB GPU (4-bit).
- Serves via Ollama tag `slid-llm` or any `SLID_LLM_URL` OpenAI-compatible endpoint.
- Refuses empty prompts, invented PERsiST seat prices, fake x402 debits, and invented cache/thrift %.

## Locked prices (SoT) — tokens first

Peg: **1 ARN token ≡ $0.01**. Always `N tokens ($X)`.

| Item | Tokens | $ |
|------|--------|---|
| PSI Meter | **7,900**/seat/mo · **79,000**/seat/yr | ($79) · ($790) |
| PSI Org | **19,900**/mo | ($199) |
| PSI Embed | **99,000**/product/yr | ($990) |
| Lab Pass | **89,900**/yr | ($899) |
| PERsiST | **25**/session + **100**/1M saved | ($0.25) · ($1) |
| ArN pilot | **2,000** via `SPL-ArN-pilot2026` | ($20) |

When discovery files disagree, cite `https://www.slidphilabs.com/llms.txt`.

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
# rebuild corpus (writes data/corpus.jsonl — gitignored)
python -m slid_llm.corpus

# QLoRA (GPU)
python -m slid_llm.train_qlora --rebuild-corpus --max-steps 60

# chat through local host
python -m slid_llm.host "What does PSI Meter cost?"

# probe host
python -m slid_llm.host --health
```

Environment:

- `SLID_LLM_URL` — default `http://127.0.0.1:11434` (ArN Fly uses `ARN_SLID_LLM_URL`)
- `SLID_LLM_MODEL` — default `slid-llm`
- `SLID_LLM_BASE` — HuggingFace base id for train
- `SLID_LLM_HEADERS` / `ARN_SLID_LLM_HEADERS` — optional JSON or `Key: Value; …` for tunnels

## ArN gateway

Model id `slid-llm` on Agent-Rider-Network. Set `ARN_SLID_LLM_URL` (required on Fly). Wake-only AWS GPU design: `Agent-Rider-Network/docs/SLID_LLM_AWS.md`. Thrift public harness: `Agent-Rider-Network/PUBLIC-HARNESS.md`.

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
3. Optional: `ollama create slid-llm -f Modelfile` and `python -m slid_llm.host "What does PSI Meter cost?"` — expect **$79** / **$790**.
