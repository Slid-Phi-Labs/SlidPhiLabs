# cuni

Shared CuNi silent-error rules for the lab: three regex heuristics that flag
quiet correctness bugs in source snippets - money written as floats,
timezone-free `new Date()`, and crypto amounts as floats. This package is the
single implementation; `@slidphi/sdk` and `@slidphi/cuni-api` re-export it
and must never fork the rules. Findings are advisory prompts to inspect,
not proofs, and a clean scan proves only that no pattern matched.

## Install

Node with ESM support; zero package dependencies, no environment variables,
no services. Private workspace package - import from `./index.mjs` (or
`./silent-rules.mjs`) inside the monorepo. Keep secrets in the vault, never
in scanned fixtures committed here.

## Usage

Entry point: `index.mjs` (re-exports `./silent-rules.mjs`).

```js
import { silentErrors } from "./index.mjs";

silentErrors("const price = 19.99");
// [{ rule: "money-float",
//    detail: "A money field uses a decimal literal without bigint, Decimal, or cents." }]

silentErrors("const priceCents = 1999");
// []
```

Run the suite: `npm test` (`node --test silent-rules.test.mjs`).

## Testing

`npm test` covers each rule firing and its clean counterpart staying silent,
plus a timed hot-path prove (1000 scans of a ~4 KB mixed corpus) that prints
`duration_ms` as a test diagnostic - the measured row in `PERF.md` comes from
that diagnostic, not from budget text.

## License

Dual-licensed AGPL-3.0-or-later OR the Slid Phi Labs, Inc Commercial License. See the LICENSE files at the owning project root.

## Time to first success (<=15 min)

1. Open the product directory / surface for **cuni**.
2. Follow Install (or use the already-wired test command in the manifest).
3. Run the default test or Usage example - expect a clear pass or an honest toolchain block (no fake green).

Cold-start target: **<= 15 minutes** on a clean machine with documented runtimes.

