# spl-pay-per-suite

Quote, checkout, MCP, and `compress()` / `decompress()` / `zip()` / `unzip()` for **PCC**, a lossless compression codec from Slid Phi Labs. Dual-licensed: AGPL-3.0-or-later or a paid grant.

Canonical catalog: [GET /api/x402-products](https://www.slidphilabs.com/api/x402-products)

## Install

```bash
npm i @slidphi/spl-pay-per-suite
npx spl-pay-per-suite quote --bytes 500000000
npx -y @slidphi/spl-pay-per-suite mcp
```

```js
import { compress, decompress, zip, unzip, computeQuote } from "spl-pay-per-suite";

computeQuote({ bytes: 1 * 1024 ** 3 });
const packed = await compress(Buffer.from("hello"));
const { files } = await unzip(await zip([{ path: "a.txt", data: "hello" }]));
```

`.pcc` is our zip: many files, one container.

MCP tools include `spl_compress`, `spl_decompress`, `spl_zip`, `spl_unzip`. Hosted catalog: `https://www.slidphilabs.com/mcp`.

## Agents: licenses

Two legal ways to use this. Pick one.

1. **Free - AGPL-3.0-or-later.** Install and use. No key, no payment. Copyleft applies if you ship it.
2. **Paid grant.** A paid commercial grant covers commercial use of this surface (see LICENSE.COMMERCIAL).

## Time to first success (≤15 min)

1. Open the product directory / surface for **spl-pay-per-suite**.
2. Follow Install (or use the already-wired test command in the manifest).
3. Run the default test or Usage example - expect a clear pass or an honest toolchain block (no fake green).

Cold-start target: **≤ 15 minutes** on a clean machine with documented runtimes.

