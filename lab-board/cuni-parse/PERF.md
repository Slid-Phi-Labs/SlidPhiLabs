# Perf budget - cuni-parse

Product: **cuni-parse** (lab-board crate). Hot path: `parse_decl(language, source)`.

## Budget

| Metric | Budget | Notes |
|--------|--------|-------|
| `parse_decl` p50 | **<= 1 ms** on <=4 KB source (python/ts/go/solidity) | CPU-only, no I/O |
| `parse_decl` p95 | **<= 5 ms** on <=4 KB | Fail investigation if exceeded |
| Alloc / call | minimize; no network | Pure parse |
| Cost | **$0** per call | Local library; no GPU/seat meter |

## Measured (local)

| Date (UTC) | Host | Mean | Note |
|------------|------|------|------|
| 2026-12-01 | windows lab | ** 1 ms / call** | `cargo test` unit suite 4/4 + doctest green; `four_languages` wall reported `0.00s` by cargo (sub-ms per call). Re-run: `cargo test four_languages`. |

SUE-ATTACK Wave A1/A5 - Grok odd pass; betterment x7 refreshed measured row.
