# @slidphi/sdk

Private ESM facade for lab-board consumers. It gives monorepo packages one
stable entry point for two underlying modules: the Ed25519 identity
issuer/verifier and the CuNi silent-error rules. It adds one small helper of
its own, `observeCall`, for caller-owned observability receipts. The package
keeps no state, opens no sockets, and reads no environment variables.

Important identity caveat: `issueIdentity` generates a fresh keypair on every
call and embeds the public key in the token. `verifyIdentity` therefore
proves signature integrity and expiry — not that a trusted issuer minted the
token. Do not use it alone as an authorization boundary.

## Install

Node with ESM support is the only runtime requirement; there are no package
dependencies. This package is `private: true` and is not published — consume
it inside the monorepo by relative import (see Usage) or a workspace path.
No environment variables or secrets are required.

## Usage

Entry point: `index.mjs`. Re-exports the lab identity issuer and the
CuNi silent-error rules, and adds `observeCall` (see Observability).

```js
import { issueIdentity, verifyIdentity, silentErrors } from "./index.mjs";

verifyIdentity(issueIdentity({ agent_id: "lab" })).ok; // true
silentErrors("const price = 1.25").map((row) => row.rule);
// ["money-float"]
```

Run the suite: `npm test` (`node --test sdk.test.mjs`).

## Testing

`npm test` runs `sdk.test.mjs`: identity roundtrip, tampered/expired
refusals, silent-error rules, stable token/verify result shapes (the API
contract), `observeCall` receipts with no argument leakage, and the
recovery path (failed call is receipted and rethrown; expired identities
are discarded and re-issued).

## Correctness contract

- `issueIdentity({ agent_id, ttl_seconds = 900 })` returns
  `{ body, sig, public_key }`, all base64url strings. Each call issues a
  fresh keypair; there is no registry to consult or revoke against.
- `verifyIdentity(token)` returns `{ ok: true, claims }` or, for
  well-formed tokens, `{ ok: false, reason: "bad_signature" | "expired" }`.
  Malformed tokens may throw during decode/key construction — callers must
  catch at their boundary and treat throws as invalid input.
- `silentErrors(source)` coerces nullish input to empty text and always
  returns an array of `{ rule, detail }` findings (possibly empty).
- `observeCall` never changes the wrapped call's value or error: it
  returns `{ value, receipt }` on success and rethrows on failure.

## Accessibility and help

No UI and no CLI ship with this package, so help lives in text: this README
is plain Markdown for screen readers and keyboard-only terminal workflows,
and `index.mjs` carries JSDoc docstrings (`@typedef`, `@param`, `@returns`)
so editors surface types and examples on hover. Test names state the
behavior they prove, and `npm test` output does not rely on color alone.
If an executable is ever added, it must provide `--help` and remain fully
keyboard-operable before release.

## Observability

The SDK is silent by default: no logs, metrics, or network calls.
`observeCall(name, fn, { correlation_id, onReceipt })` wraps one
synchronous call and produces a receipt
`{ correlation_id, fn, ok, duration_ms, error? }` for the caller's own
structured log. Receipts deliberately exclude arguments, tokens, and
source text, so they are safe to ship to log sinks.

## Recovery

There is nothing to restart or drain: every export is stateless, so
recovery is re-issue and re-run. Expired or tampered tokens are discarded,
never repaired; issue a fresh identity instead. `silentErrors` is pure and
idempotent, so re-running it after a caller failure is always safe.
Rolling back means reverting to the previous package version/path — no
persisted data or migration is involved.

## License

Dual-licensed AGPL-3.0-or-later OR the Slid Phi Labs, Inc Commercial License. See the LICENSE files at the owning project root.

## Time to first success (≤15 min)

1. Open the product directory / surface for **lab-sdk**.
2. Follow Install (or use the already-wired test command in the manifest).
3. Run the default test or Usage example — expect a clear pass or an honest toolchain block (no fake green).

Cold-start target: **≤ 15 minutes** on a clean machine with documented runtimes.

