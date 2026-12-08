# @slidphi/sdk

Public ESM facade for lab-board and ArN consumers. One import covers:

- Ed25519 identity issuer/verifier (`issueIdentity` / `verifyIdentity`)
- CuNi silent-error rules (`silentErrors`)
- Warrant verify HTTP client (`warrantVerify`)
- Streamable-HTTP MCP client (`mcpListTools` / `mcpCall`)
- Typed errors (`SdkError`) and `observeCall` receipts

Identity helpers keep no state, open no sockets, and read no environment.
HTTP helpers (`warrantVerify`, `mcp*`) talk to the public lab doors and accept
an injected `fetchImpl` for tests.

Important identity caveat: `issueIdentity` generates a fresh keypair on every
call and embeds the public key in the token. `verifyIdentity` therefore
proves signature integrity and expiry â€" not that a trusted issuer minted the
token. Do not use it alone as an authorization boundary.

## Install

Prepared for npm as `@slidphi/sdk` (first publish pending owner OTP auth - registry 404 until then). Installable today from the monorepo workspace:

### 1. Monorepo workspace (default)

Inside `lab-board/monorepo` the package is already on the workspace path:

```bash
cd lab-board/monorepo
pnpm install
# consumers import by package name once workspace deps are declared, or:
node -e "import('@slidphi/sdk').then(m => console.log(Object.keys(m)))"
```

Relative import from a sibling package:

```js
import { issueIdentity, warrantVerify, mcpCall } from "../../packages/sdk/index.mjs";
```

### 2. Git dependency (private clone)

```bash
# SSH (lab machine with deploy key / gh auth)
npm install git+ssh://git@github.com/Slid-Phi-Labs/SlidPhiLabs.git#main:lab-board/monorepo/packages/sdk

# Or file: path when the repo is already checked out beside the consumer
npm install file:../SlidPhiLabs/lab-board/monorepo/packages/sdk
```

Node with ESM support is required. There are **no** npm runtime dependencies.
No environment variables are required for identity / silent-errors. Warrant
and MCP helpers use public HTTPS by default:

| Helper | Default endpoint |
| --- | --- |
| `warrantVerify` | `https://www.slidphilabs.com/api/warrant/verify` |
| `mcpListTools` / `mcpCall` | `https://www.slidphilabs.com/mcp` |

Override with `verifyUrl` / `endpoint` when pointing at a local site server.

### 3. Publish (blocked without GO)

Publishing `@slidphi/sdk` to npm (even as a restricted org package) is an
irreversible registry mutate. Do **not** run `npm publish` until the operator
sets `ship_go` / explicit GO for that publish. Until then, use workspace or
git/`file:` install above.

## Usage

```js
import {
  issueIdentity,
  verifyIdentity,
  silentErrors,
  warrantVerify,
  mcpListTools,
  mcpCall,
  SdkError,
} from "./index.mjs";

verifyIdentity(issueIdentity({ agent_id: "lab" })).ok; // true
silentErrors("const price = 1.25").map((row) => row.rule);
// ["money-float"]

// Warrant pre-spend check (HTTP). Missing token returns a typed reason.
const wv = await warrantVerify({ warrant: "w1...." });
// { ok: false, valid: false, reason: "..." }

// MCP discovery + tool call (HTTP JSON-RPC)
const listed = await mcpListTools();
const disco = await mcpCall({ name: "spl_discover", arguments: {} });
```

Run the suite: `npm test` (`node --test sdk.test.mjs`).

## Testing

`npm test` runs `sdk.test.mjs`: identity roundtrip, tampered/expired
refusals, silent-error rules, stable token/verify result shapes,
`observeCall` receipts, Warrant verify with a mocked fetch, MCP list/call
with a mocked fetch, and `SdkError` shape.

## Correctness contract

- `issueIdentity({ agent_id, ttl_seconds = 900 })` returns
  `{ body, sig, public_key }`, all base64url strings. Each call issues a
  fresh keypair; there is no registry to consult or revoke against.
- `verifyIdentity(token)` returns `{ ok: true, claims }` or, for
  well-formed tokens, `{ ok: false, reason: "bad_signature" | "expired" }`.
  Malformed tokens may throw during decode/key construction â€" callers must
  catch at their boundary and treat throws as invalid input.
- `silentErrors(source)` coerces nullish input to empty text and always
  returns an array of `{ rule, detail }` findings (possibly empty).
- `warrantVerify` never throws on network/HTTP failure; it returns
  `{ ok: false, valid: false, reason }`. Missing warrant â†' `missing_warrant`.
- `mcpCall` throws `SdkError("missing_tool")` when `name` is empty; network
  failures return `{ ok: false, reason }` instead of throwing.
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

The SDK is silent by default: no logs, metrics, or network calls from the
identity/rules surface. `observeCall(name, fn, { correlation_id, onReceipt })`
wraps one synchronous call and produces a receipt
`{ correlation_id, fn, ok, duration_ms, error? }` for the caller's own
structured log. Receipts deliberately exclude arguments, tokens, and
source text, so they are safe to ship to log sinks. HTTP helpers do not
log request bodies.

## Recovery

Identity/rules are stateless: expired or tampered tokens are discarded,
never repaired; issue a fresh identity instead. `silentErrors` is pure and
idempotent. HTTP helpers are retry-safe for read paths (`warrantVerify`,
`mcpListTools`, read-only tools/call). Rolling back means reverting to the
previous package version/path â€" no persisted data or migration is involved.

## License

Dual-licensed AGPL-3.0-or-later OR the Slid Phi Labs, Inc Commercial License. See the LICENSE files at the owning project root.

## Time to first success (â‰¤15 min)

1. Open `lab-board/monorepo/packages/sdk`.
2. Follow Private install (workspace or `file:`).
3. Run `npm test` â€" expect a clear pass or an honest toolchain block (no fake green).

Cold-start target: **â‰¤ 15 minutes** on a clean machine with documented runtimes.
