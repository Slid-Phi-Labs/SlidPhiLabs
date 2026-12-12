# @slidphi/lab-identity

Ed25519 agent identity issuer + verifier. Tokens are self-issued (the
public key travels inside the token), so verification proves signature
integrity and expiry only - never trusted issuance or authorization. See
`SECURITY.md` for the full trust model before gating anything on it.

## Usage

Entry point: `ed25519.mjs`. Issues time-boxed identity tokens
(`{ agent_id, exp, alg }` + Ed25519 signature + SPKI public key).

```js
import { issueIdentity, verifyIdentity } from "./ed25519.mjs";

const id = issueIdentity({ agent_id: "lab-seat" });
verifyIdentity(id); // { ok: true, claims: { agent_id, exp, alg: "Ed25519" } }
verifyIdentity({ ...id, sig: "AA" + id.sig.slice(2) });
// { ok: false, reason: "bad_signature" }
```

Expired tokens refuse with `expired`; malformed tokens refuse with
`malformed` (verification never throws). Issuing with an empty
`agent_id` or a non-finite `ttl_seconds` is a programmer error and throws
`TypeError`. Run the suite: `npm test` (`node --test ed25519.test.mjs`).

## Recovery

Nothing persists in this package, so recovery is re-issue: discard an
expired, tampered, or malformed token and mint a fresh one. Revocation
and backup/restore live at the ledger layer (`@slidphi/db`), not here.

## See also

- [`@slidphi/db`](../monorepo/packages/db/README.md) - Postgres ledger
  schema for filed identities and receipts (revocation lives there).
- [`@slidphi/sdk`](../monorepo/packages/sdk/README.md) - monorepo facade
  re-exporting this issuer/verifier with observability receipts.
- [`@slidphi/rider-api`](../monorepo/apps/rider-api/README.md) - rider
  package surface with the never-throws safe verifier.

## License

Dual-licensed AGPL-3.0-or-later OR the Slid Phi Labs, Inc Commercial License. See the LICENSE files at the owning project root.

## Time to first success (<=15 min)

1. Open the product directory / surface for **lab-identity**.
2. Follow Install (or use the already-wired test command in the manifest).
3. Run the default test or Usage example - expect a clear pass or an honest toolchain block (no fake green).

Cold-start target: **<= 15 minutes** on a clean machine with documented runtimes.

