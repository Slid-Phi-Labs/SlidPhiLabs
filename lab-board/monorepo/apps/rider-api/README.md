# @slidphi/rider-api

Private workspace package that exposes the lab's Ed25519 identity issuer
as the rider-api surface: issue a short-lived agent identity token, verify
its signature and expiry, and - at trust boundaries - verify safely with
`verifyIdentitySafe` so malformed input returns a reason instead of
throwing. It keeps no state and opens no sockets; tokens are self-issued
(the public key travels inside the token), so verification proves
integrity and expiry, not trusted issuance.

## Install

Node with ESM support; no package dependencies and no environment
variables. This package is `private: true` - consume it inside the
monorepo by relative import from `index.mjs` (see Usage). Secrets belong
in the vault: issued private keys are ephemeral and never leave the
issuing call in this API.

## Usage

Entry point: `index.mjs`. It re-exports `issueIdentity` /
`verifyIdentity` from `lab-board/identity/ed25519.mjs` and adds
`verifyIdentitySafe` (never throws; returns a receipt - see
Observability).

```js
import { issueIdentity, verifyIdentity } from "./index.mjs";

const id = issueIdentity({ agent_id: "rider-api" });
// { body: "<base64url>", sig: "<base64url>", public_key: "<base64url>" }

verifyIdentity(id).ok; // true
verifyIdentity({ ...id, sig: id.sig.slice(0, -2) + "AA" }).reason;
// "bad_signature"
```

Run the suite: `npm test` (`node --test test.mjs`).

## Testing

The suite imports through `./index.mjs` (the package surface, not the
underlying module) and covers: issue/verify roundtrip, tampered and
expired refusals, stable token/claims shapes, safe-verify receipts with
no token leakage, and recovery by re-issue after expiry.

## Correctness contract

- Token shape is exactly `{ body, sig, public_key }` (base64url strings);
  claims are `{ agent_id, exp, alg: "Ed25519" }` with `exp` in epoch
  seconds (default TTL 900s).
- `verifyIdentity` fails closed with `bad_signature` or `expired` for
  well-formed tokens and may throw on malformed ones;
  `verifyIdentitySafe` converts every failure - malformed included - into
  `{ ok: false, reason }` and never throws.
- Verification proves the embedded key signed the body and the token is
  unexpired. It does not prove a trusted issuer, revocation status, or
  authorization; gates belong to callers (see `SECURITY.md`).

## Accessibility and help

No UI and no CLI ship here, so help is textual: this README is plain
Markdown for screen readers and keyboard-only terminal workflows, and
`index.mjs` carries JSDoc docstrings (`@typedef`, `@param`, `@returns`)
so editors show types and the worked example on hover. Test names state
the behavior they prove in words; `npm test` output does not rely on
color alone. There is no `--help` because there is no executable; any
future CLI must provide `--help` and full keyboard operation.

## Observability

The raw issuer/verifier are silent. `verifyIdentitySafe` returns a
receipt `{ correlation_id, fn, ok, duration_ms, reason? }` and can push
it to a caller-supplied `onReceipt` sink for one structured log line per
verification. Receipts never contain token fields, signatures, keys, or
source material, so they are safe for shared logs.

## Recovery

Nothing persists, so there is nothing to restart, drain, or migrate.
Expired, tampered, or malformed tokens are discarded - never repaired -
and recovery is simply issuing a fresh identity and re-running the
caller flow (safe and idempotent: issuing has no side effects beyond the
returned value). Rolling back means reverting to the previous package
version; no stored data changes shape.

## License

Dual-licensed AGPL-3.0-or-later OR the Slid Phi Labs, Inc Commercial License. See the LICENSE files at the owning project root.

## Time to first success (<=15 min)

1. Open the product directory / surface for **rider-api**.
2. Follow Install (or use the already-wired test command in the manifest).
3. Run the default test or Usage example - expect a clear pass or an honest toolchain block (no fake green).

Cold-start target: **<= 15 minutes** on a clean machine with documented runtimes.

