# BETTERMENT-37 - slid-llm (2026-12-03)

**Surface:** `packages/slid-llm`  
**Branch:** `betterment/x37-slid-llm` (worktree `%TEMP%\spl-slid-llm-x37-wt`)  
**Base:** `origin/main` @ `43778eaa`  
**Version:** 0.2.0 -> **0.2.1**  
**Gates:** no push / no Fly / no Ollama recreate / no QLoRA retrain unless operator go.

## Pass 0 - audit

| Severity | Finding |
|----------|---------|
| P0 | `corpus.py` Q&A still taught **Meter $25/$250**, Org **$79**, Embed **$490**, **PERsiST not on sale** |
| P0 | README claimed "Keeps PERsiST off sale" while SYSTEM_PROMPT already had on-sale rates |
| P1 | No ArN OS / PSI-engine framing in prompt or corpus |
| P1 | No thrift honesty / invent-cache refuse in host |
| P1 | Modelfile could drift from `__init__.SYSTEM_PROMPT` |
| P2 | Missing SECURITY.md / PERF.md / price smoke / `.betterment.json` |
| P2 | `data/corpus.jsonl` gitignored with no `.gitkeep`; no public harness pointer |
| OK | SYSTEM_PROMPT / Modelfile on main already had $79/$790 Meter + PERsiST usage rates |
| OK | Baseline pytest 7 passed before loop |

**Score (subjective):** honesty ~45 -> target ≥90 after fixes.

## Passes 1-37

1. Bump package story to **0.2.1** in `__init__.py`.
2. Expand **SYSTEM_PROMPT**: ArN door, PSI engine, Org/Embed/Lab Pass, thrift separate headlines.
3. Sync **Modelfile** SYSTEM to the same prompt text.
4. Fix corpus lead-product QA (drop "PERsiST not on sale").
5. Fix corpus Meter QA -> **$79/$790** + Org/Embed/Lab Pass.
6. Fix corpus PERsiST quote -> **on sale** $0.25 / $1/1M (no invent seat).
7. Add Lab Pass **$899** QA.
8. Add ArN vs PSI engine QA.
9. Add thrift / cache honesty QA (corpus pin cite-only).
10. Add pilot **SPL-ArN-pilot2026** QA.
11. Add refuse invent-cache QA.
12. Keep refuse invent-x402 QA.
13. Filter discovery chunks with stale PERsiST/Meter strings.
14. Add `priced_lab_qas()` helper for tests.
15. Wire `corpus.main` CLI print row count.
16. Host: expand `_UNSAFE` invent-cache/thrift needles.
17. Host: `SLID_LLM_HEADERS` / `ARN_SLID_LLM_HEADERS` support.
18. Host: `health()` probe.
19. Host: optional `max_tokens` / `num_predict`.
20. Host CLI `--health` / `--max-tokens`.
21. Tests: locked-book needles in priced QAs.
22. Tests: built corpus rejects stale Meter/PERsiST.
23. Tests: version + SYSTEM_PROMPT ArN/cache lines.
24. Tests: refuse invent cache / fake 95%.
25. Tests: health-down honest.
26. Tests: Modelfile tracks SYSTEM_PROMPT prices.
27. README: remove off-sale claim; SoT table; ArN/env.
28. README: link ArN AWS wake doc + PUBLIC-HARNESS.
29. Add **SECURITY.md**.
30. Add **PERF.md**.
31. Add **scripts/smoke_prices.py**.
32. Add **data/.gitkeep**.
33. Add **.betterment.json** (pytest + smoke gates).
34. CHANGELOG **0.2.1** entry.
35. pyproject version **0.2.1**.
36. train_qlora docstring: rebuild corpus after price edits.
37. Seal this journal; verify pytest + smoke.

## Verify

```
python -m pytest tests -q     -> 14 passed
python scripts/smoke_prices.py -> ok slid-llm 0.2.1 price smoke
python -m slid_llm.corpus      -> 47 rows (discovery + priced QAs)
```

## Deferred (operator)

- [ ] `ollama create slid-llm -f Modelfile` (refresh live tag SYSTEM)
- [ ] QLoRA `--rebuild-corpus` retrain on GPU
- [ ] Push `betterment/x37-slid-llm` / PR
- [ ] Point AWS wake-only GPU at this Modelfile when provisioned
- [ ] Merge adapter into Ollama GGUF (still prompt-SYSTEM authority)

## Product frame sealed

ArN = OS desk | PSI = thrift engine | slid-llm = lab-grounded local chat for that story.
