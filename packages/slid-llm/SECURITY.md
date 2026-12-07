# Security — slid-llm

- **No secrets in corpus.** Discovery text and priced Q&A only; refuse invented live debits.
- **Refuse paths** in `host.chat`: empty prompts; invent PERsiST seat / x402 debit / cache hit / thrift %; invent Rider JWT; invent Warrant receipt.
- **Local by default.** `SLID_LLM_URL` defaults to loopback. Do not expose Ollama `11434` to `0.0.0.0/0`.
- **Tunnel headers.** Optional `SLID_LLM_HEADERS` / `ARN_SLID_LLM_HEADERS` for Cloudflare/named tunnels — treat as credentials; never commit.
- **Weights.** Adapter / safetensors under `adapters/` are gitignored; do not publish customer data inside adapters.
- **Price honesty.** Corpus filters stale “PERsiST not on sale” / Meter `$25` / Org `$79` / Embed `$490` / Lab Pass `$495` chunks so fine-tunes do not relearn wrong rates.
- **Contact.** `corey@slidphilabs.com` · Cherry Hill lab.
