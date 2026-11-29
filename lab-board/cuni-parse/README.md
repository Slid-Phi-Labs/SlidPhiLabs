# cuni-parse

A tiny, dependency-free Rust library in the lab's CuNi tooling: it finds the
top-level declaration name in a source snippet for the four languages the
silent-error pass needs (`python`, `typescript`, `solidity`, `go`). It is a
discovery hint, not a real parser — see `SECURITY.md` before trusting output.

## Quick start — time-to-first-success ≤ 15 min (cold start)

1. **Step 1 — toolchain.** Install Rust (rustup) so the pinned toolchain in
   `rust-toolchain.toml` resolves; a working linker is required to run tests.
2. **Step 2 — depend on it.** From a sibling crate in this repo:
   `cuni-parse = { path = "../cuni-parse" }` in your `Cargo.toml`
   (adjust the relative path to where you checked it out).
3. **Step 3 — first success.** Call `parse_decl` (example under Usage)
   and run `cargo test` in this directory; the `four_languages` test is the
   green bar. No environment variables, keys, or services are needed.

## Usage

Library crate, entry point `src/lib.rs`: `parse_decl(language, source)`
finds the top-level declaration for `python` / `typescript` / `solidity`
/ `go`, returning `None` for anything else. Cases below are pinned by
the in-crate `#[test] four_languages`.

```rust
use cuni_parse::parse_decl;

let d = parse_decl("python", "def spend():\n  pass").unwrap();
assert_eq!(d.name, "spend");
assert_eq!(d.kind, "function");

assert!(parse_decl("rust", "fn spend() {}").is_none());
```

Run the suite: `cargo test` (needs the Rust toolchain in
`rust-toolchain.toml`; native builds are blocked on boxes without a
linker, including this one).

## Testing

`cargo test` runs the in-crate `four_languages` test (one pinned case per
supported language). Unsupported languages return `None`, as shown in Usage.
On hosts where the linker is blocked, the suite cannot run locally — run it
in CI or on the first host with a working toolchain and record the result in
`PERF.md`.

## Correctness contract

The invariants callers may rely on are stated in the crate-level rustdoc
in `src/lib.rs` and pinned by tests: exact lowercase language names,
fail-closed `None` for unsupported input, non-empty ASCII names, first
keyword substring matching (comments match — by design), and pure,
deterministic output. Anything outside that contract is a bug.

## Accessibility and help

There is no UI and no CLI, so the accessible surface is the documentation
itself: this README is plain Markdown (screen-reader and keyboard friendly
in any terminal), and every public item carries rustdoc docstrings with
parameters, return meaning, and a runnable example (`cargo doc --open`).
There is no `--help` because there is no executable; if one is ever added,
it must ship `--help` and fully keyboard-operable output before release.

## Observability / receipts

The library emits no logs, metrics, or receipts by design — it is pure and
silent. Pipelines that need observability should wrap the call and record
their own receipt with a correlation / request id: language, SHA-256 of the
source (never the source itself — see `SECURITY.md`), result kind/name or
`None`, and duration. That keeps one structured log line per parse at the
caller layer, where identity and retention policy live.

## Recovery

There is no state to restart, drain, or migrate: a failed or `None` parse
can simply be re-run (idempotent — same input, same output) or fall back to
a real parser. Recovering from a bad release means rollback to the previous
crate version pinned in `Cargo.lock`; no data recovery is ever required
because the crate persists nothing.

## License

Dual-licensed AGPL-3.0-or-later OR the Slid Phi Labs, Inc Commercial License. See the LICENSE files at the owning project root.

## Time to first success (≤15 min)

1. Open the product directory / surface for **cuni-parse**.
2. Follow Install (or use the already-wired test command in the manifest).
3. Run the default test or Usage example — expect a clear pass or an honest toolchain block (no fake green).

Cold-start target: **≤ 15 minutes** on a clean machine with documented runtimes.

