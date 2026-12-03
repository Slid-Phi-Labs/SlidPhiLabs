# PSI vs PERsiST — naming glossary

Updated 2026-11-30. TOP100 #30. Canonical prices: `docs/site/pricing.json` (raised book). **Do not invent PERsiST rates.**

| Name | What it is | On sale? | Quote this |
|---|---|---|---|
| **PSI Meter** | Spend / call log seat for agents. SKU `psi-meter`. | Yes | **$79**/seat/mo or **$790**/seat/yr; includes 500 sessions + 50M tokens saved/mo (default cap $150); free tier 1 seat · 10k calls/mo · 7-day retention. Checkout `/pay?sku=psi-meter`. Old $25/$250 retired. |
| **PSI Org** | Crew seat for the same spend log. SKU `psi-org`. | Yes | **$199**/mo; includes 2500 sessions + 250M tokens saved (cap $500). Checkout `/pay?sku=psi-org`. Old $79 retired. |
| **PSI Embed** | Commercial code license to ship psi closed (unified grant). SKU `psi-embed-grant`. | Yes (written grant) | **$990**/product/year (fair-use 1B tokens saved/yr). Not an AGPL lane. Old $490 retired. |
| **Lab Pass** | Annual lab bundle (Chamber year + Rider Solo year + PSI Meter seat + Warrant add-on year). SKU `lab-pass`. | Yes | **$899**/yr (parts $1,190). PCC excluded. Old $495 retired. |
| **psi (runtime)** | Licensed runtime tree: boot, doctor gate, observatory, retrieval scorer, savings meter. Public repo; **commercial seat only** since 2026-10-28. | Via Meter / Org / Embed | Pre-2026-10-28 AGPL copies stay AGPL; new use is commercial. |
| **PERsiST** | Persistent Super Intelligence product face: empty-start folded memory (`spl-heart`), session + token-saved billing model. Page `/persist`. | Usage on sale | PAYG: **$0.25/session** + **$1.00 per 1M tokens saved**; free 5,000 folded tokens/day. SKUs `persist-session`, `persist-saved-1m`. |

## Confusion killers

- **PSI ≠ PERsiST.** Meter/Org/Embed are the sold seats. PERsiST is the empty-start memory product billed at the PAYG rates above (or included allowances on Meter/Org/Embed).
- **Do not** map `persist` checkout aliases to a PERsiST fee unless the SKU is `persist-session` / `persist-saved-1m`. Catalog aliases that point `persist` → `psi-meter` sell the Meter seat.
- Link: ledger [psi.md](./psi.md) · site `/persist` · `/wiki/psi` · `/pricing`.
