# Changelog

## Unreleased

- **Open product guide.** The chat page is now a plain chatbot for visitors: no Agent Rider seat,
  no ArN token, no sign-in, no payment. It answers about PCC: Mosaic (compression, aimed at files,
  logs and other telemetry) and CuNi with Chamber, using the lab's own pages, prices from
  `pricing.json`, and a short hand-checked answer set. It does not quote the withdrawn benchmark
  total and does not promise savings on logs or telemetry.
- **Abuse limits:** per-visitor rate limit, message length cap, a daily cap on model calls and
  tokens that falls back to page-only answers with a friendly note, and no keys in the browser.
- Entry point is `python -m slid_llm.server` (`slid-llm-guide`). Rebuild the page chunks with
  `scripts/build_guide_knowledge.py` after the site changes.

## 0.2.3 - 2026-12-07

- **Betterment x34:** ArN pack prices (1k/10k/100k), Rider Solo/Team/Fleet, Warrant add-on,
  CuNi co-lead, `/claim` pilot funnel, Lab Pass parts composition, TeachAid suspended,
  AgentHQ honesty in SYSTEM / Modelfile / corpus.
- Host refuses invent Rider JWT / invent Warrant receipt; `--health` probes once;
  `--temperature` / `--timeout` CLI flags; `chat(..., timeout=)`.
- Broader stale-discovery filter (Org $79, Embed $490, Lab Pass $495).
- Tests + smoke pin pack/Rider/Warrant/claim/CuNi needles. Encoding cleanup on docs.

## 0.2.2 - 2026-12-03

- **Tokens first:** SYSTEM / Modelfile / corpus quote `N tokens ($X)` with peg
  `1 token = $0.01`. Never dollars alone. ArN ledger is the unit of account;
  PSI Meter/Org/Embed/Lab Pass/PERsiST expressed in ARN tokens.

## 0.2.1 - 2026-12-03

- Price honesty A-37 betterment: corpus Q&A locked to Meter **$79/$790**, Org **$199**,
  Embed **$990**, Lab Pass **$899**, PERsiST **on sale** ($0.25 / $1/1M); strip stale
  discovery chunks (`not on sale`, Meter `$25`).
- ArN OS framing in SYSTEM_PROMPT / Modelfile (PSI engine under ArN; pilot promo;
  thrift headlines separate; never invent cache hits).
- Host: refuse invent-cache/thrift strings; optional headers; `--health`; `max_tokens`.
- Tests + `scripts/smoke_prices.py`; SECURITY.md / PERF.md; README SoT table.

## 0.2.0 - 2026-11-27

- First shippable slid-llm package: corpus builder from public discovery files,
  QLoRA trainer for Qwen2.5-7B-Instruct, Ollama/OpenAI-compatible host client,
  refuse paths for empty prompts and unsafe lab requests, pytest suite wired
  for GID EXEC, Modelfile for local `slid-llm` tag, dual-license NOTICE.
- Local RTX 5070 QLoRA receipt: 60 steps on 41 corpus rows, train_loss ~1.19,
  final mean_token_accuracy ~0.93; adapter lands under `adapters/slid-llm-qlora`
  (gitignored weights). Ollama tag `slid-llm` serves the system-prompt host.
- GID: registered product scored 100 (gaps none) across betterment + 11
  score-only passes.

## 0.1.0 - 2026-11-27

- Scaffold only (superseded the same day by 0.2.0).
