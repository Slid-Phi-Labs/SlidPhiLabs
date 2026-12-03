# slid-llm BETTERMENT ×100

**Status:** curriculum v2 scaffold — **lab kept** + customer service + sales + business acumen.  
**No full GPU ×100 yet.**  
**Branch:** `betterment/slid-llm-x100`  
**Date:** 2026-12-03

## Ask

×100 betterment where the model learns **customer service, sales, and business acumen**, without throwing away lab product knowledge.

## Track mix (100 passes)

| Passes | Track | Count |
|--------|--------|------:|
| 1–40 | **Lab** — honesty, ArN/PSI/Rider ladder, key products, discovery, ops | 40 |
| 41–60 | **Customer service** | 20 |
| 61–80 | **Sales** (incl. lab pitches & objections) | 20 |
| 81–100 | **Business acumen** | 20 |

Shared honesty core prepended to every non-core pass: `tokens-peg`, `refuse-invented-debits`, `cite-llms-txt`.

## Picking rule

1. Keep substantial lab SoT (not a thin stub).
2. Add CS / sales / acumen as first-class training subjects.
3. Sales/CS drills may use lab SKUs; still refuse invented discounts, credits, ARR.
4. No medical/Drive-dump subjects.

## Where to run trains (credits / GPUs)

| Door | Status on this machine | Use for ×100? |
|------|------------------------|---------------|
| **Local RTX 5070 12GB** | Ready (Program Files Python312 + CUDA); already did QLoRA + merge | Yes — default for small pass batches |
| **AWS us-east-2 wake-only GPU** | Preferred when `aws login` works; spend limit exists; stopped unless called | Yes — after interactive `aws login` |
| **Runpod** | API key / `runpodctl` not configured here | Yes — after you set `RUNPOD_API_KEY` |
| **ArN lab meter tokens** | Buy ArN usage / pilots | **No** — not cloud GPU payment |
| **MongoDB / Docker credits** | Unspent in lab notes | **No** — not GPU |
| **Super Protocol startup credits** | Funding note ($5k confidential GPU) if accepted | Maybe — separate signup |

Train remains **opt-in** (`betterment_x100 pass N --train`). Push/Fly/merge gated.

## Commands

```text
cd packages/slid-llm
python scripts/build_curriculum_100.py
python -m slid_llm.curriculum list --family sales
python -m slid_llm.betterment_x100 status
python -m slid_llm.betterment_x100 pass 41          # CS corpus only
python -m slid_llm.betterment_x100 pass 41 --train  # GPU
```

## Pass log

