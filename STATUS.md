# Lab status — 2026-12-02

Canonical public sentence lives in README.md. If a page disagrees, the page is wrong. Prices: `docs/site/pricing.json`.

## Lead

**PSI → Rider.** PSI Meter/Org/Embed first; Agent-Rider signed name second. TeachAid / SPU is **suspended** (residual — not on sale).

| Seat | Price |
|------|-------|
| PSI Meter | $79/mo · $790/yr |
| PSI Org | $199/mo |
| PSI Embed | $990/yr |
| PERsiST PAYG | $0.25/session + $1/1M tokens saved |
| Lab Pass | $899/yr |
| Suite meter | $0.25/GB (bulk $0.20; 1 GB free once/address) |
| Warrant | $8/mo · $80/yr add-on |
| Rider | Solo $12 · Team $49 · Fleet $199 |

## Surfaces

| Role | Where | Notes |
|------|-------|-------|
| Brand domain | www.slidphilabs.com | Custom domain → Fly |
| Fly site | `spl-slidphilabs` | Live prod (`docs/site/fly.toml`) |
| Rider | agentrider.fly.dev | Live. Fly-only — `agentrider.vercel.app` is 402-dead |
| ArN OS | spl-arn.fly.dev | Product OS |
| CuNi Studio | spl-cuni-studio.fly.dev | Live |
| PSI / PERsiST | /persist | Lead product page |

**Vercel:** account/projects 402-locked. Treat all `*.vercel.app` lab hosts as dead. Prefer Fly secrets / private GH Actions for secrets — never public git or chat.

## Identities

- GitHub: `ceedot-rock` / org `Slid-Phi-Labs`. Corey Ptaszenski. Inbox corey@slidphilabs.com.
- Do not treat `nektaronbase-cell` sports-sims apps as lab products.

## Owner clicks still open

1. Post Show HN for PSI (`~/psi/HN-SHOWHN.md`) — Corey only.
2. Archive every `host-*` dump (not products).
3. Create GitHub org pin set if still open.
