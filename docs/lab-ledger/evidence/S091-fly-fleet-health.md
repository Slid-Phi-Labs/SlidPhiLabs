# S091 — Fly fleet core apps health matrix

Probed **2026-12-07** (solidify-pulse). JSON twin: `S091-fly-fleet-health.json`.

## Core matrix (must be green)

| App | URL | HTTP | OK |
|-----|-----|------|----|
| spl-arn | https://spl-arn.fly.dev/healthz | 200 | ✓ |
| www api | https://www.slidphilabs.com/api/health | 200 | ✓ |
| agentrider (brand) | https://agentrider.fly.dev/api/health | 200 | ✓ |
| spl-agentrider | https://spl-agentrider.fly.dev/api/health | 200 | ✓ |
| spl-cuni-studio | https://spl-cuni-studio.fly.dev/health | 200 | ✓ |
| awlpay | https://awlpay.fly.dev/health | 200 | ✓ |
| gitdepot-hub | https://gitdepot-hub.fly.dev/health | 200 | ✓ |
| spl-quikgater-browser-worker | …/health | 200 | ✓ |
| spl-quikgater-fly-edge | …/health | 200 | ✓ |

**Core: 9 / 9 green.**

## Non-core / tracked elsewhere

| App | Result | Note |
|-----|--------|------|
| cuni-studio.fly.dev `/health` | 404 | Alias lag; use `spl-cuni-studio` |
| ollama.slidphilabs.com `/api/tags` | 530 | Tunnel flake → **S092** |

## Verdict

Core Fly fleet health matrix **green** for solidify S091. Orphans / suspended apps (teachaid, exactodds-api, lab-agent2) out of core scope.
