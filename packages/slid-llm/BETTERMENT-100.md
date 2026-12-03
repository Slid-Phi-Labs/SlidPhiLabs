# slid-llm BETTERMENT ×100 (subject curriculum)

**Status:** scaffold sealed — curriculum + harness only. **No ×100 GPU train yet.**  
**Branch:** `betterment/slid-llm-x100` (worktree).  
**Date:** 2026-12-03

## Ask

Betterment ×100 on slid-llm where **each pass is a different subject of information for training**.

## How subjects were picked

Priority order (not alphabetical):

1. **Honesty / unit of account** — peg `1 token = $0.01`, refuse dollars-alone, thrift headlines stay separate, refuse invented debits/secrets, cite `llms.txt`.
2. **Lead product ladder** — ArN product OS → PSI engine → Rider → PERsiST usage → Lab Pass / packs / pilot / pay doors.
3. **Discovery surfaces** — `llms.txt`, `llms-full`, `ai.txt`, agents/humans, platform/agents.json, SECURITY/PERF/README.
4. **GID major products** — one slice per major registered product (CuNi, suite/PCC, Warrant, AwLPay, TeachAid, GitDepot, …). Tiny CuNi satellites folded into tool-name subjects where they share one story.
5. **Ops / train / host** — Ollama tag, QLoRA path, corpus builder, GGUF merge, ArN gateway, Fly tunnel, pytest, no-push default.
6. **Bounded fill to 100** — remaining `pricing.json` keys + stranger-first-run + lab tone.

**Excluded on purpose:** invented SKUs, medical/Alzheimer research, personal Drive dumps (b.Elba), unverified thrift %.

## Artifacts

| Path | Role |
|------|------|
| `data/curriculum.json` | 100 subjects + seeds + picking_rule + train_defaults |
| `data/subjects/NNN-slug.jsonl` | Per-subject chat rows (SYSTEM = tokens-first) |
| `data/passes/pass-NNN-*.jsonl` | Built on demand: subject + shared honesty core |
| `scripts/build_curriculum_100.py` | Regenerates curriculum + subject JSONL |
| `src/slid_llm/curriculum.py` | `list` / `show` / `build-pass` / `build-all-passes` |
| `src/slid_llm/betterment_x100.py` | `status` / `plan` / `pass` / `subjects` (`--train` opt-in) |

Shared honesty core (prepended to every non-core pass): `tokens-peg`, `refuse-invented-debits`, `cite-llms-txt`.

## Train defaults (when operator says go)

- `max_steps_per_pass`: 20  
- `continue_adapter`: true  
- `merge_ollama`: false (explicit go)  
- `push`: false  

Suggested first GPU batch later: passes **1–10** (honesty + lead ladder), then stop for review.

## Commands

```text
cd packages/slid-llm
python scripts/build_curriculum_100.py
python -m slid_llm.curriculum list
python -m slid_llm.curriculum show 9
python -m slid_llm.betterment_x100 status
python -m slid_llm.betterment_x100 plan 1
python -m slid_llm.betterment_x100 pass 1          # corpus only
python -m slid_llm.betterment_x100 pass 1 --train # GPU opt-in
```

## Pass log

(corpus-only scaffold; train lines appear when `--train` is used)


- Pass 009 (arn-product-os): corpus 12 rows (corpus only) — 2026-12-03
