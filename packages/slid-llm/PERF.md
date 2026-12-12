# Performance - slid-llm

## Train (local RTX-class 12 GB)

- Base: `Qwen/Qwen2.5-7B-Instruct` | QLoRA 4-bit | r=16 α=32.
- Early receipt (2026-11-27): 60 steps / ~41 rows | ~12.5 min | train_loss ~1.19 | mean_token_accuracy ~0.93 | ~10 GB VRAM.
- Later receipts (operator GPU): 8h corpus QLoRA then AgentBibleCodec continue-train -> merged q8_0 GGUF served as Ollama `slid-llm` (~8.1 GB). Prompt SYSTEM remains the live price authority until Modelfile/tag refresh.
- Rebuild corpus before retrain after price/ArN/Rider Q&A edits: `python -m slid_llm.train_qlora --rebuild-corpus --max-steps 60`.

## Serve

- Ollama tag `slid-llm` from Modelfile (prompt SYSTEM) or from merged GGUF via `Modelfile.merged` when present.
- Host door prefers `/v1/chat/completions`, falls back to `/api/chat`.
- Optional `--max-tokens` / `num_predict`, `--temperature`, `--timeout` for short outs (ArN thrift hygiene kinship).
- `--health` probes once and exits.

## ArN path

- Cold start dominates when origin is wake-only GPU (see ArN `docs/SLID_LLM_AWS.md`).
- Echo / honesty benches do not need this host; thrift-peak / live `slid-llm` do.
