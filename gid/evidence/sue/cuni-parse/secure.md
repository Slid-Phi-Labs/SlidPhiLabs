# Security prove log - cuni-parse

Dated: 2026-11-29.

## Attempted

```
cargo test
```

Result: **blocked** on this host (`Application Control policy has blocked this file` / prior missing `link.exe`). No fabricated green.

## Offline review

- Entry: `parse_decl` - no network, no secrets in API.
- Fail closed: unknown language -> `None` (documented in README Usage).

Muse: add SECURITY.md threats (Wave A2). Re-run prove when toolchain unblocked; paste output here.
