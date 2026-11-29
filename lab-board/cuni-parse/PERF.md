# Perf budget — cuni-parse

Product: **cuni-parse** (lab-board crate). Hot path: `parse_decl(language, source)`.

## Budget

| Metric | Budget | Notes |
|--------|--------|-------|
| `parse_decl` p50 | **≤ 1 ms** on ≤4 KB source (python/ts/go/solidity) | CPU-only, no I/O |
| `parse_decl` p95 | **≤ 5 ms** on ≤4 KB | Fail investigation if exceeded in CI when linker available |
| Alloc / call | minimize; no network | Pure parse |
| Cost | **$0** per call | Local library; no GPU/seat meter |

## Measured (local)

When `cargo test` can link on this host, record wall time from the `four_languages` / hot-path bench here.

| Date (UTC) | Host | Mean | Note |
|------------|------|------|------|
| 2026-11-29 | windows lab | *pending linker* | Application Control blocks `cargo` (os 4551). Budget stands; measure on first green `cargo test`. |

SUE-ATTACK Wave A1/A5 — Grok odd pass.
