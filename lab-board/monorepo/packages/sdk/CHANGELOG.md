# Changelog - @slidphi/sdk

## 0.2.0 - 2026-12-07 - identity + Warrant + MCP

- Added `warrantVerify` (HTTP pre-spend verify), `mcpListTools` / `mcpCall`
  (Streamable-HTTP JSON-RPC), and typed `SdkError`.
- Documented private install (workspace / `file:` / git) and that npm publish
  stays blocked without operator GO.
- Suite covers mocked Warrant + MCP paths.

## 2026-11-26 - GID depth pass (new product)

- Added real suite `sdk.test.mjs` (roundtrip, refusals, rules re-export)
  and wired `npm test` (G-WIRE-01).
- Suite green: 3 pass / 0 fail. Cut `package-lock.json`.
- Documented real `Usage` with verified example output.

## 0.1.0 - GID baseline

- Initial standing-record entry.
