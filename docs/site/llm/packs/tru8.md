# TRU8 - LLM prompt pack (live)

Demo compression client (`@slidphi/tru8` on npm).
Two tiers, enforced in code - not on trust:

- **Local, free forever:** all-zero input packs to 8 bytes and round-trips
  synchronously. Nothing else runs locally.
```js
import { compress, decompress } from "@slidphi/tru8";
const packed = compress(Buffer.alloc(1_000_000)); // 8 bytes, sync, free
```

```bash
npx @slidphi/tru8            # public demos (zeros, trigram, dict block)
npx @slidphi/tru8 zeros N    # pack N zeros locally, prints receipt
```

Rules: licensed token paths (T_SPARSE and friends) throw
`LicensedPathError` pointing at the paywall - that is the product working,
not an error to route around. Production residual is a $1,900/year inquiry
(corey@slidphilabs.com, subject TRU8), not a download.

Status live: zeros demo verified locally this session (1M zeros -> 8 bytes);
hosted path inherits the [pcc pack](pcc.md) live endpoint. Note: the
package README still says `@cptasz13/tru8` in places - the published name
is `@slidphi/tru8`.
