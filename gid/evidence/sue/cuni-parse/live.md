# Live parity - cuni-parse

Dated: **2026-11-29** (SUE-ATTACK).

## Claim

Offline crate: behavior is defined by in-crate `#[test]` (`four_languages` and peers) in `src/lib.rs`. No production HTTP surface for this arm.

## Drift list

| Surface | Expected | Live / this host | Drift |
|---------|----------|------------------|-------|
| `cargo test` | green | **blocked** - `cargo` Application Control os 4551; no `link.exe` historically | EXEC prove deferred; do not claim green prove |
| API / Fly | n/a | n/a | none |
| Parse API | `parse_decl` returns None for unknown langs | code + README usage match | none observed in source review |

## Re-check

Re-run this file within 30 days or after first successful `cargo test` on a linkable host. Attach command output under `secure.md` when prove lands.

SUE-ATTACK Wave A3 - Grok odd pass.
