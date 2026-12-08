# @slidphi/cuni-api

Private workspace package exposing the CuNi silent-error rules as a small
API for lab tooling. `silentErrors(source)` scans a source snippet for three
classes of quiet correctness bugs (money as floats, local-time dates, crypto
amounts as floats) and returns advisory findings. `scanSource` wraps the same
scan with a source-free observability receipt. The rule implementation is
shared with the site lab and the SDK - this package never forks it.

## Install

Node with ESM support; no package dependencies beyond Node built-ins, no
environment variables, and no services. This package is `private: true` -
consume it inside the monorepo by relative import from `index.mjs`. Scanned
source can contain secrets: findings and receipts never echo it, and callers
must keep raw source out of logs (see Observability).

## Usage

Entry point: `index.mjs`. It re-exports `silentErrors` from
`lab-board/cuni/silent-rules.mjs` (the shared CuNi silent-error rules)
and adds `scanSource(source, options)` returning `{ findings, receipt }`.

```js
import { silentErrors } from "./index.mjs";

silentErrors("const price = 1.5").map((row) => row.rule);
// ["money-float"]
```

Run the suite: `npm test` (`node --test test.mjs`).

## Testing

`npm test` imports through `./index.mjs` (the package surface) and covers:
the money-float rule, exact-money and empty/nullish inputs staying clean,
time-local and crypto-float findings, scan receipts carrying a SHA-256 of
the source but never the source itself, and pure re-runs returning
identical findings.

## Rule catalog

| Rule | Flags | Passes when |
|------|-------|-------------|
| `money-float` | money word + decimal literal, no exact type | amount uses `bigint`, `Decimal`, or `cents` |
| `time-local` | `new Date(` with no timezone/UTC handling | code names a zone or converts via UTC/ISO |
| `crypto-float` | wei/lamports/satoshi/token_amount as a float | amount is integral or exact-typed |

## Correctness contract

`silentErrors` and `scanSource` coerce nullish input to empty text and
always return findings as an array of `{ rule, detail }` (possibly empty);
they do not throw on ordinary bad input. Findings are heuristic lint
signals from regexes over the shared rule file - a finding is a prompt to
inspect, not proof of a bug, and a clean scan is not proof of exactness.
Only `observe`-style misuse of `scanSource` options follows ordinary JS
semantics; the scan itself never mutates its input.

## Accessibility and help

No UI and no CLI ship here, so help is textual: this README is plain
Markdown for screen readers and keyboard-only terminal workflows, the
rule catalog above states each rule in words, and `index.mjs` carries
JSDoc docstrings (`@typedef`, `@param`, `@returns`) for editor hover
help. Test names describe behavior in words and `npm test` output does
not rely on color alone. There is no `--help` because there is no
executable; any future CLI must provide `--help` and full keyboard use.

## Observability

`silentErrors` is silent. `scanSource` returns (and can push via
`onReceipt`) a receipt `{ correlation_id, fn, ok, duration_ms,
source_sha256, finding_count }` - one structured log line per scan with a
hash of the source for correlation, never the source itself. That keeps
scans auditable in shared logs without leaking the code being scanned.

## Recovery

Both functions are pure and stateless, so recovery is re-run: a failed
caller flow can scan the same input again and will get identical
findings (idempotent by construction). Nothing persists, so there is no
restart, drain, or data repair; rolling back means reverting to the
previous package version, and rule changes land in the shared rule file,
never as a fork inside this package.

## License

Dual-licensed AGPL-3.0-or-later OR the Slid Phi Labs, Inc Commercial License. See the LICENSE files at the owning project root.

## Time to first success (<=15 min)

1. Open the product directory / surface for **cuni-api**.
2. Follow Install (or use the already-wired test command in the manifest).
3. Run the default test or Usage example - expect a clear pass or an honest toolchain block (no fake green).

Cold-start target: **<= 15 minutes** on a clean machine with documented runtimes.

