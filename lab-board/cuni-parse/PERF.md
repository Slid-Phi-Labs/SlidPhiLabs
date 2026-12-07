# Perf budget — cuni-parse

Product: **cuni-parse** (lab-board crate). Hot path: `parse_decl(language, source)`.

## Budget

| Metric | Budget | Notes |
|--------|--------|-------|
| `parse_decl` p50 | **≤ 1 ms** on ≤4 KB source (python/ts/go/solidity) | CPU-only, no I/O |
| `parse_decl` p95 | **≤ 5 ms** on ≤4 KB | Fail investigation if exceeded |
| Alloc / call | minimize; no network | Pure parse |
| Cost | **$0** per call | Local library; no GPU/seat meter |

## Measured (local)

| Date (UTC) | Host | Mean | Note |
|------------|------|------|------|
| 2026-12-07 | windows lab | sub-ms / call (cargo wall often prints `0.00s`) | Honesty: cargo's `four_languages` wall of `0.00s` is timer granularity, not a claim of zero work. Re-run: `cargo test four_languages -- --nocapture`. betterment ×57. |

SUE-ATTACK / betterment ×57 — measured row with wall-clock honesty.
