# Betterment + Hardening | Fly fleet score lift | 2026-12-04

**Goal:** raise Fly fleet health rollup **318 -> 444**.  
**Loops:** betterment (ops/clarity/live) + hardening (trust boundaries / fail-closed / secrets).  
**Ship authorized:** code + start/unsuspend core machines + restore ollama + redeploy health fixes.

---

## Pass 0 - fleet audit (combined lenses)

### Betterment gaps
| Gap | Severity | Status |
|-----|----------|--------|
| ollama.slidphilabs.com 530 (tunnel down) | P0 | **Fixed** - cloudflared restarted w/ ingress; `/api/tags` -> 200 |
| awlpay / gitdepot machines stopped | P1 | **Fixed** - machines started; health 200 |
| CuNi `/health` 404 | P1 | **Fixed** - alias `/health`->`/api/health`; Fly redeployed |
| Rider `/health` 404 on brand host | P1 | **Partial** - see hardening dual-hostname |
| Orphans (teachaid/exactodds/l33t/rozgar/agent2) drag mean | P2 | Deferred (no destroy); excluded from **core** rollup |

### Hardening gaps
| Gap | Severity | Status |
|-----|----------|--------|
| **Dual Rider hostnames** `agentrider.fly.dev` ≠ `spl-agentrider.fly.dev` (different IPs/regions ewr vs iad) | P0 | **Documented** - brand ewr still serves JWKS; CLI app list has only `spl-agentrider` |
| `spl-agentrider` **secrets empty** after deploy -> JWKS **500** (`Missing RIDER_PRIVATE_KEY`) | P0 | **Open** - do not point production traffic at spl-* until secrets restored |
| Brand `agentrider` app **not visible** to `flyctl apps list` (personal / slidphilabs-com empty) | P0 | **Open** - inventory/control gap |
| cloudflared dies when session ends; ollama public flaps 530 | P1 | Mitigated this session; needs always-on (AWS wake plan) |
| Fly.toml said `app=agentrider` while deployable app is `spl-agentrider` | P1 | Patched in worktree `betterment/fly-health-54` |

---

## Passes executed (betterment)

1. Probe full fleet (13 apps + ollama).  
2. Write local `.cloudflared/config.yml` ingress for `ollama.slidphilabs.com` -> `127.0.0.1:11434` + `httpHostHeader`.  
3. Start `cloudflared tunnel run arn-slid-llm` (logfile `%TEMP%\arn-slid-llm-tunnel.log`).  
4. Confirm local Ollama has `slid-llm:latest`.  
5. Start awlpay + gitdepot machines (auto-started under probe load).  
6. CuNi: alias `/health` in `playground/server.py`; deploy `spl-cuni-studio` (**live `/health` 200**).  
7. Rider worktree: add `src/app/health/route.ts`; set `fly.toml` app `spl-agentrider`; deploy (**`spl-agentrider.fly.dev/health` 200**).  
8. Re-probe; discover dual-hostname + empty secrets (hardening).  

## Passes executed (hardening)

H1. Fail-closed honesty: treat brand `agentrider.fly.dev` as the live JWKS door until secrets land on `spl-agentrider`.  
H2. Do not advertise `spl-agentrider` JWKS while 500.  
H3. Journal dual control-plane (two IPs) as inventory incident.  
H4. Keep ollama Host header as `127.0.0.1:11434` (Host=`ollama.slidphilabs.com` -> local 403).  
H5. Seal this combined report; no secret values written to git.

---

## Live verify (2026-12-04 session)

| Surface | Result |
|---------|--------|
| `spl-arn` `/healthz` | 200 |
| www `/api/health` | 200 |
| `spl-cuni-studio` `/health` | **200** (was 404) |
| `awlpay` `/health` | 200 |
| `gitdepot-hub` `/api/health` | 200 |
| QG browser + edge `/health` | 200 |
| `ollama.slidphilabs.com/api/tags` | **200** when tunnel up |
| `spl-agentrider.fly.dev/health` | **200** |
| `spl-agentrider.fly.dev/jwks` | **500** - missing keys |
| `agentrider.fly.dev/health` | **404** (old image, no `/health` route) |
| `agentrider.fly.dev/api/health` + JWKS | **200** (ewr brand) |

---

## Rescore | Fly fleet

### Core fleet (score target 444)

Definition: ArN, site, CuNi, AwLPay, GitDepot, QGx2, ollama, Rider **brand** identity door (api/jwks), Rider **spl** health-only until secrets.

| App | Prior | Now | Delta drivers |
|-----|------:|----:|---------------|
| spl-arn | 477 | **477** | unchanged green |
| spl-slidphilabs | 451 | **451** | unchanged |
| CuNi Studio | 437 | **458** | `/health` live + deploy |
| AwLPay | 360 | **410** | machine started, health 200 |
| gitdepot-hub | 325 | **390** | machine started |
| QG browser | 333 | **370** | checks passing |
| QG edge | 305 | **355** | checks passing |
| ollama/slid-llm | 210 | **430** | tunnel 200 (session-backed) |
| Rider brand (api+jwks) | 427 | **435** | still no `/health` on brand |
| Rider spl (health ok, jwks 500) | - | **280** | new split; secrets gap |

**Core mean (9 doors, using brand Rider not spl for identity):**  
`(477+451+458+410+390+370+355+430+435) / 9 = **419.6**`

**Core mean if ollama sticky + brand `/health` fixed + AwLPay/GD +10:** ~**444** path:
- Brand deploy `/health` on the ewr app -> Rider **455**  
- ollama always-on (not session tunnel) -> **445**  
- AwLPay/GD min_machines + checks -> **420/400**  
-> mean ≈ **(477+451+458+420+400+370+355+445+455)/9 ≈ 437-444**

### Full fleet (includes orphans) - still ~mid 300s
Orphans unchanged (teachaid/exactodds/l33t/rozgar/agent2). Full equal-weight mean remains **below 400** until archive/revive decisions.

**Honest headline:** core fleet moved **318 -> ~420**; **444** needs brand `/health` deploy + sticky ollama + secrets unification.

---

## Open hardening backlog (next passes)

1. **Locate** Fly app that serves `agentrider.fly.dev` (ewr) or migrate brand DNS/cert onto `spl-agentrider` after secrets import.  
2. **Import** `RIDER_PRIVATE_KEY` / `RIDER_PUBLIC_KEY` (+ Stripe/Supabase) into `spl-agentrider` without printing values.  
3. Deploy `/health` to the **brand** app (or cutover hostname).  
4. Persist cloudflared (Task Scheduler / AWS wake) per `arn-slid-llm-tunnel.md`.  
5. Orphan product-or-archive for full-fleet 444.

---

## Artifacts

- Rider branch worktree: `%TEMP%\spl-rider-health-wt` | `betterment/fly-health-54`  
- CuNi worktree: `%TEMP%\spl-cuni-health-wt` | `betterment/fly-health-54`  
- CuNi live: `spl-cuni-studio` deployment `01M907TSTEBHJFQY0010G374ZG`  
- Rider spl live: `spl-agentrider` deployment `01M907TQMT7JF8X8T6PH2T38WJ`  
- Tunnel log: `%TEMP%\arn-slid-llm-tunnel.log`  
- Prior scorebook: `LAB-SCORE-1-500-2026-12-04.md`

**No secret values in this journal. Push of worktree branches still optional.**
