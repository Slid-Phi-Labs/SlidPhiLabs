# Security

Report vulnerabilities to **corey@slidphilabs.com**, or use GitHub's private
vulnerability reporting on this repository (Security tab, "Report a
vulnerability"). Do not file public issues with exploit details.

Include what is affected, steps or inputs to reproduce, and what you expected
versus what happened. You can expect an acknowledgement within 3 business days.
We will keep you updated while we investigate and credit you unless you prefer
to stay anonymous.

## In scope

- The npm clients (`slid-phi`, `spl-pay-per-suite`) and `mcp-shim.js`
- The pccz archive path (`src/pccz.mjs`)
- `phi-rest` static hosting and the sealed-boot path
- The hosted API contract documented in this repo (not the private encoder)

## Out of scope

- The hosted encoder and lab machine internals
- Social engineering, spam, or denial-of-service against hosted demos

## Incident response

One-page card: [docs/INCIDENT-RESPONSE.md](docs/INCIDENT-RESPONSE.md) — triage,
revoke/rotate table, billing stops, restore limits, drill log.

## Standing rules

- Do not commit `sk_`, `rk_`, `whsec_`, or service-role keys.
- Public npm packages in this org are stubs or quote rails. They are not the engine.
- Rider JWTs are short-lived ES256. Verify against JWKS; do not send secrets to agents.
- Combined GC engine is private. Measurement pages contain no coefficients.


## Supported versions

| Surface | Version / pin | Notes |
|---------|---------------|-------|
| Site / Fly spl-slidphilabs | tip of main | Public HTML + /api/* on this repo |
| Root npm package.json | 2.3.2 | MCP shim + site scripts |
| ArN OS (spl-arn) | 0.9.8-os | Separate repo; cite its SECURITY |
| @slidphi/spl-pay-per-suite | published package version | Suite meter rails |

Only the current mainline of each surface above is supported. Historical tags and retired SKUs are out of support.

## PERF / abuse stamp (2026-12-02)

- Public pages are static or thin Node handlers; prefer cache-bust pins on /assets/chrome.*.
- Checkout and x402 paths fail closed on missing Stripe / bad SKU.
- Anonymous suite free tier: first 1 GB once per address (lifetime); meters enforce min charge and spend caps where published.
- Do not load-test production /pay, /api/checkout, or Fly apps without operator OK.
