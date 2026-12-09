# Security - cuni-parse

`cuni-parse` is a small, pure, in-memory Rust library. Its only entry point is
`parse_decl(language, source)`, which scans a caller-supplied source string for
one top-level declaration keyword in `python`, `typescript`, `solidity`, or
`go`. It performs no I/O, no network access, no environment access, and contains
no `unsafe` code. The threats below are therefore mostly about how callers use
its output and how much untrusted input they hand it.

## Threats and mitigations

### Threat 1 - Resource abuse via oversized input
An attacker who controls `source` can supply a very large string and force a
linear scan plus a name allocation on every call. **Mitigation:** callers must
enforce the size budget in `PERF.md` (hot path budgeted at <=4 KB) before
calling, and treat this crate as one step in a pipeline that already caps input
size. The function itself allocates only the returned declaration name.

### Threat 2 - Misparse used as an authorization or routing decision
The parser is a deliberately naive substring harness: it finds the first
keyword anywhere in the text, including inside comments or string literals, and
returns `None` for unsupported languages. An adversary can craft source that
misleads it. **Mitigation:** never use a returned `Decl` as proof of scope,
ownership, or permission. It is a discovery hint for a silent-error pass;
security decisions belong to real parsers and auth gates upstream.

### Threat 3 - Injection through the returned name
`Decl.name` is restricted during collection to ASCII alphanumerics and
underscore, which removes most metacharacters, but callers may still place the
name into shells, HTML, SQL, or file paths. **Mitigation:** treat `name` as
untrusted data at every sink and encode or parameterize it there; this crate
never executes, renders, or opens anything itself.

### Threat 4 - Secret leak through caller logging
Source passed to `cuni-parse` may contain credentials or proprietary code. The
crate stores nothing and logs nothing, so any leak would come from callers.
**Mitigation:** do not log raw `source` around calls; the examples in this
repository use dummy snippets only, and secrets belong in the vault, never in
fixtures.

### Threat 5 - Supply-chain drift
`Cargo.toml` currently declares zero dependencies - the whole attack surface is
`src/lib.rs` plus the Rust toolchain pinned in `rust-toolchain.toml`.
**Mitigation:** keep the dependency list empty unless a change is reviewed;
any future dependency needs a stated reason in the changelog and a lockfile
update in the same change.

## Reporting

Report suspected issues to the lab owner (Slid Phi Labs) with a minimal
`parse_decl` input that reproduces the problem. Do not include real secrets in
reports or fixtures.
