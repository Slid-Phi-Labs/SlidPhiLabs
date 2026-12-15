# spl-pay-per-suite Changelog

## 1.2.6
- Descriptions and README corrected: Slid Phi Labs does not offer hosted compression;
  PCC ships as a local codec. No pricing or per-GB claims.
- Removed the hosted-compression client: compress, decompress, zip, unzip, quote,
  checkout and job-submit APIs, the ./quote export, the spl_compress family of MCP
  tools, and the quote/pay/job CLI commands. Kept: CuNi tools, x402 catalog and buy,
  agent discovery, MCP server.

## 1.2.5
- MCP registry: added mcpName io.github.ceedot-rock/spl-pay-per-suite and
  server.json manifest for the official MCP Registry.

## 1.2.4
- Scoped name: package moved to @slidphi/spl-pay-per-suite to match the
  registry. Unscoped name stays deprecated and keeps resolving.

## 1.2.3 - 2026-09-29
- Release packaging: dual license (AGPL-3.0-or-later OR Slid Phi Labs
  Commercial) files in the published tarball, CHANGELOG added.
- Dual-licensed lossless compression client: quotes, checkout, and MCP.
  First 2 GB/month free, then 8¢/GB.
- 13/13 tests pass.
