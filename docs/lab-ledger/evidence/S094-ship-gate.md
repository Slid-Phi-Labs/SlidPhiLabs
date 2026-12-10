# S094 - ship-gate on site + ArN dirty trees

Audit **2026-12-07** (solidify-pulse). No push / Fly (no `ship_go`).

## Inventory

| Repo | Branch | vs remote | Dirty |
|------|--------|-----------|-------|
| `SlidPhiLabs` | `work/sue-v2-labwide-attack` | tracking origin same branch | **79** paths (site blog/press-kit/pilots/vercel, funding, SOLIDIFY evidence, ...) |
| `Agent-Rider-Network` | `main` | `origin/main` | **4** (`llms.txt`, `PQ_SENTINELS_LIVE.md`, `README.md`, `vendor/RIDER_PQ_SENTINELS_VERSION`) |

### Open PRs (sample)

- SlidPhiLabs: Dependabot #156-#161, TruGame #135, rescue #134 (and more)
- Agent-Rider-Network: (listed at audit time via `gh pr list`)

## Live smoke

| URL | HTTP |
|-----|------|
| https://www.slidphilabs.com/claim | 200 |
| https://www.slidphilabs.com/hq | 200 |
| https://www.slidphilabs.com/api/health | 200 |
| https://spl-arn.fly.dev/healthz | 200 |
| https://spl-arn.fly.dev/llms.txt | 200 |

## Price peg spot (local `pricing.json`)

- `arn-team` $79 | `psi-meter` $79 | `rider-solo` $12

## Verdict: **HOLD**

**Blockers**

1. Large dirty site tree (79) on feature branch - do not ship without PR hygiene + `ship_go`.
2. ArN `main` dirty (4) including live `llms.txt` engines sync - needs commit/PR then Fly `ship_go`.
3. No exact-word go for push/Fly this pulse.

**Ready**

- Live claim/hq/healthz smokes green.
- Price peg spot-check coherent.

**Next (await go)**

- `await go: push` - commit/PR site solidify artifacts + ArN llms/PQ pin.
- `await go: fly` - publish ArN `llms.txt` + site `/press-kit` `/pilots` blog posts after merge.

Also written: `%TEMP%\ship-gate-report.md` (copy of this verdict).
