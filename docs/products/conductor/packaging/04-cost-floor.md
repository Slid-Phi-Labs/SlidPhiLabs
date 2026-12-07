# 04 — Cost floor sketch (ESTIMATES labeled)

Opened 2026-11-28: `conductor/wrangler.toml` (Worker + static assets; TASKS KV and Artifacts bindings commented out), Cloudflare Workers pricing page, internal `catalog.csv`.

## Priced from the opened Cloudflare page (Standard usage model)

| Item | Price (Cloudflare docs, fetched 2026-11-28) |
|---|---|
| Workers Paid minimum | $5 / mo / account |
| Requests included | 10M / mo, then $0.30 per additional 1M |
| CPU included | 30M CPU-ms / mo, then $0.02 per additional 1M CPU-ms |
| Static asset requests (panel UI) | Free and unlimited |
| Egress / bandwidth | No charge |
| Free plan (dev only) | 100k req/day, 10 ms CPU/invocation — not a production offer |

## Worked estimate — one Team tenant, modest use (ESTIMATE)

Assumptions (labeled, not measured): 5 operator seats; 2,000 verified actions/seat-mo = 10,000 mutating calls; 100k read/feed calls; 5 ms CPU average per Worker invocation.

- Requests: 110k/mo — inside the 10M included. Marginal request cost: ~$0.
- CPU: 110k x 5 ms = 0.55M CPU-ms — inside 30M included. Marginal CPU cost: ~$0.
- Worker floor per tenant therefore collapses to the shared $5/mo account minimum (ESTIMATE: effectively <$1/tenant-mo at this scale if tenants share one account; $5/mo if each Pilot gets its own account).

Conclusion (estimate): the Worker is not the cost driver. The floor is set by the UNPRICED items below — do not quote margins until they are measured.

## UNPRICED / not opened (never guess in a quote)

| Cost | Why unpriced here | Next step |
|---|---|---|
| CuNi emit service (`CUNI_SERVICE_URL`, default cuni-studio.fly.dev) | Its hosting bill is not in any file opened | Read its Fly bill / config; meter per-emit CPU-seconds |
| Cloudflare KV / Artifacts / Queues (commented in wrangler.toml) | Bindings exist as comments; their price rows were below the fetched truncation | Re-open pricing page KV/Artifacts sections before enabling |
| LLM review pass (`AI` binding, tasks.ts review) | Model + token cost not opened | Name the model, price per 1k tokens, or make it buyer-key |
| Arm compute (rider-x402 Fly host) | Catalog gives sell prices (2c-25c), not unit costs | Measure per-call wall time on the 120 s cap worst case |
| Human support / onboarding | No staffing model opened | Owner decision; Pilot flat fee must cover it |

## Floor rule (proposal)

Never sign a Pilot/Enterprise deal below: (emit-service + arm compute at p95 usage) + (support hours x loaded rate) + $5/mo infra, each line measured or explicitly estimated in the quote. The $2,500 Pilot anchor in 01-tiers.md is a discussion anchor vs. market anchors, NOT a cost-derived floor — the cost floor is genuinely low on infra and unknown on services/people today.
