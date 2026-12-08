# BETTERMENT-34 - slid-llm (2026-12-07)

**Surface:** `packages/slid-llm`  
**Branch:** `betterment/x34-slid-llm` (worktree `%TEMP%\spl-slid-llm-x34-wt`)  
**Base:** `origin/main` @ `28da20d1`  
**Version:** 0.2.2 -> **0.2.3**  
**Gates:** no push / no Fly / no Ollama recreate / no QLoRA retrain unless operator go.

## Pass 0 - audit

| Severity | Finding |
|----------|---------|
| P0 | SYSTEM / corpus omit **ArN pack** prices (`arn-tokens-1k` 1,000 ($10) | `10k` 7,900 ($79) | `100k` 69,000 ($690)) |
| P0 | SYSTEM / corpus omit **Rider** Solo/Team/Fleet and **Warrant** $8 Solo add-on |
| P1 | Pilot funnel only names ArN redeem - missing public `/claim` door |
| P1 | No **CuNi** co-lead framing; no Lab Pass **parts** composition; TeachAid / AgentHQ honesty gaps |
| P1 | Host does not refuse invent-rider-JWT / invent-warrant-receipt |
| P1 | `host.main --health` calls `health()` twice |
| P2 | `.betterment.json` still says **0.2.1**; CHANGELOG / SECURITY / PERF mojibake |
| P2 | README time-to-first-success still dollar-leads; SoT table missing packs/Rider |
| P2 | PERF still describes prompt-only serve; merged GGUF / ABC chain undocumented |
| P2 | smoke + tests do not pin pack / Rider / claim needles |
| OK | Baseline pytest **14 passed**; `smoke_prices` ok **0.2.2**; corpus **47** rows; tokens-first Meter/Org/Embed/Lab Pass/PERsiST locked |

**Score (subjective):** product-surface honesty ~72 -> **~93** after fixes.

## Passes 1-34

1. Bump package story to **0.2.3** in `__init__.py`.
2. Expand **SYSTEM_PROMPT**: ArN pack prices tokens-first (1k/10k/100k + arn-team).
3. Expand **SYSTEM_PROMPT**: Rider Solo/Team/Fleet + Warrant add-on.
4. Expand **SYSTEM_PROMPT**: CuNi co-lead, `/claim` pilot, Lab Pass parts, TeachAid suspended, AgentHQ honesty.
5. Sync **Modelfile** SYSTEM to the same prompt text.
6. Corpus: ArN packs QA.
7. Corpus: Rider seats QA.
8. Corpus: Warrant add-on QA.
9. Corpus: Lab Pass composition QA.
10. Corpus: `/claim` + SPL-ArN-pilot2026 funnel QA.
11. Corpus: CuNi co-lead QA.
12. Corpus: TeachAid suspended QA.
13. Corpus: AgentHQ price honesty QA.
14. Corpus: refuse invent Rider JWT / Warrant receipt QAs.
15. Broader stale-discovery filter (Org $79, Embed $490, Lab Pass $495).
16. Host: refuse invent rider jwt / invent warrant receipt needles.
17. Host: `--health` probes once (no double `health()`).
18. Host: `chat(..., timeout=)` kwarg.
19. Host CLI: `--temperature` / `--timeout`.
20. Tests: priced QA needles for packs / Rider / Warrant / claim / CuNi.
21. Tests: refuse invent Rider JWT / Warrant receipt.
22. Tests: health CLI probes once.
23. Tests: Modelfile tracks pack/CuNi/claim needles.
24. `smoke_prices.py`: pack/Rider/Warrant/claim/CuNi + version 0.2.3 gate.
25. README: tokens-first time-to-first-success expect line.
26. README: SoT table adds packs / Rider / Warrant / claim; CuNi frame.
27. CHANGELOG **0.2.3** + encoding cleanup.
28. SECURITY.md: invent-rider/warrant refuse + encoding cleanup.
29. PERF.md: merged GGUF / ABC note + CLI flags + encoding cleanup.
30. `.betterment.json` version **0.2.3**.
31. `pyproject.toml` version **0.2.3**.
32. `train_qlora` docstring: rebuild after Rider/pack Q&A; tokens-first.
33. NOTICE 0.2.3 stamp + `scripts/README.md` (merge/retrain operator-gated).
34. Seal this journal; verify pytest + smoke.

## Verify

```
python -m pytest tests -q          -> 19 passed
python scripts/smoke_prices.py     -> ok slid-llm 0.2.3 tokens-first smoke
python -m slid_llm.corpus --repo ... -> 52 rows (discovery + priced QAs)
```

## Deferred (operator)

- [x] `ollama create slid-llm -f Modelfile` (2026-12-07 - tag `slid-llm:latest` 4.7 GB from x34 Modelfile; smoke Meter + packs/Rider Solo tokens-first OK)
- [ ] QLoRA `--rebuild-corpus` retrain on GPU
- [ ] Push `betterment/x34-slid-llm` / PR
- [ ] Merge/GGUF recreate if weights should carry new Q&A

## Product frame sealed

ArN = OS desk | PSI = thrift engine | Rider = identity | CuNi = exactness co-lead | slid-llm = lab-grounded local chat for that story.
