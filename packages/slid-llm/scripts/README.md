# slid-llm scripts

- `smoke_prices.py` - offline tokens-first SoT gate (SYSTEM + Modelfile + priced QAs).

Operator-gated (not shipped as auto steps):

- QLoRA rebuild: `python -m slid_llm.train_qlora --rebuild-corpus`
- Ollama recreate: `ollama create slid-llm -f ../Modelfile`
- Adapter merge / GGUF convert when present locally (see PERF.md); never run as part of betterment seal.
