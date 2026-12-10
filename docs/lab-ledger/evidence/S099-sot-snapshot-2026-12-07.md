# Session / SoT snapshot - 2026-12-07

Companion topic: `topics/lab-sot-now.md` (updated same day). **No EIN digits here.**

## Entity (pointers only)

| Field | Where |
|-------|--------|
| Legal | Delaware C-corp Slid Phi Labs, Inc. |
| EIN | offline only - `~/.slidphi/vault.env` / DPAPI - not sot/git |
| UEI / Delaware file | sot + vault (public-ok UEI) |
| Contact | corey@slidphilabs.com |

## Product priority

1. ArN OS - https://spl-arn.fly.dev  
2. CuNi co-lead  
Else engines.

## Live probe (this pulse)

| Surface | HTTP |
|---------|------|
| spl-arn `/healthz` | 200 |
| www `/api/health` | 200 |
| agentrider `/api/health` | 200 |
| spl-agentrider `/api/health` | 200 |
| spl-cuni-studio `/health` | 200 |
| awlpay `/health` | 200 |
| gitdepot-hub `/health` | 200 |
| ollama.slidphilabs.com `/api/tags` | **530** (interim tunnel; no always-on claim) |

## Git (this machine)

| Repo | HEAD | Notes |
|------|------|-------|
| Agent-Rider-Network | `main@9b44070` | dirty local llms/PQ pin files |
| Agent-Rider | `fix/s2-f14-atomic-caps@0c8fb57` | |
| SlidPhiLabs | `work/sue-v2-labwide-attack@94f3853c` | large dirty site/solidify tree |
| SLIDphiAGENT | `main@5108b31` | clean |

## SOLIDIFY

- Progress this session lineage: done climbing through ops closeout; blocked queue still `needs_go` (npm/Show HN/NSF/social).
- Ship-gate HOLD on dirty trees (S094).

## Export

Dated evidence path: this file + refreshed `lab-sot-now` memory topic.
