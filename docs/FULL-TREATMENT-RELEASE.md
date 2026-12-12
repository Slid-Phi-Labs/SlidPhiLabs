# Full Treatment Release - industry elite bar

**Doctrine:** Proof before praise. Every product release on **any** surface gets the full treatment. Half-shipped assets are not a release.

**Owner:** Corey | Slid Phi Labs  
**Applies to:** ArN, PSI, Rider, CuNi, Warrant, Tollkeeper, AgentHQ, AwLPay, Chamber, PCC, site, Carta, HN, Product Hunt, Drive, Papermark, X, email.

---

## 0. Gate (fail closed)

A release is **HOLD** until every required box in §1-§6 is green for that surface.  
Do **not** announce, upload, or post with missing screenshots, undated meters, or invented ARR.

Irreversible actions (push / Fly / HN submit / PH launch / Carta investor send) still need Corey's **exact-word go**.

---

## 1. Artifact pack (required every release)

Create/refresh a dated folder:

`Documents/releases/<product>-<version>-YYYY-MM-DD/`

| # | Artifact | Spec |
|---|---|---|
| A1 | **Hero screenshot** | 1440x900+ PNG, live product, no secrets, light/dark as shipped |
| A2 | **Flow screenshots** | ≥3: empty -> first value -> proof/receipt (or meter) |
| A3 | **Health / truth shot** | `healthz` or doctor / scoreboard transcript (dated) |
| A4 | **60s demo** | MP4 or GIF, silent-OK, captions optional; one happy path |
| A5 | **3-min demo script** | Click path + expected UI (Conductor-style checklist) |
| A6 | **One-pager** | Problem -> product -> proof -> price -> CTA (Markdown + PDF if sending) |
| A7 | **Pitch / investor slide** | At least title + traction + ask; full deck when fundraising |
| A8 | **llms.txt / AGENTS.md delta** | Public facts match the release |
| A9 | **Price peg check** | Tokens-first; cite `pricing.json` / product `llms.txt` |
| A10 | **Changelog blurb** | 5-10 lines: what shipped, what did not |

Optional but elite: OG image, logo lockup, mobile viewport shot, failure-mode shot (honest empty/error).

---

## 2. Surface matrix (full treatment checklist)

For each surface that will see the release, complete the row. Skip only with Corey OK.

| Surface | Required assets | Done when |
|---|---|---|
| **Product URL** (Fly / site) | A1-A3, A8-A10 | Live smoke green; version in healthz/UI |
| **Lab site page** | A1, A6, A9 | Copy + CTA match SoT; no stale prices |
| **Carta** Library + Data Room | A1, A6, A7 (+ A4 if video allowed) | Files visible under corp `4651124` |
| **Papermark / Drive** | A6, A7 | Link works; dated filename |
| **Show HN** | A1-A3, A6, paste pack | Owner posts; stay for comments |
| **Product Hunt** | A1-A4, gallery ≥3, maker comment | Launch day assets uploaded |
| **X / social** | A1 or A4, 1 proof number | Claims match dated corpus |
| **Email / IR note** | A6 | From `corey@slidphilabs.com` |
| **GitHub release** (if public) | A10 + binaries/notes | Tag matches version |
| **Pilot / claim** | A3, redeem path | `/claim` or promo tested once |

**ArN lead order:** product OS (`spl-arn.fly.dev`) first; PSI engine shop (`/persist`) stays a valid separate door - do not collapse.

---

## 3. Demo standard (elite)

1. **Cold start** - stranger path or demo login documented (no production secrets in recordings).  
2. **One promise** - one sentence on screen before clicks.  
3. **Proof in-frame** - meter, receipt, EXACT/REFUSE, healthz, or bond - not a slide alone.  
4. **Honest labels** - cache ≠ cost; fold-demo labeled; no blended vanity %.  
5. **Fallback line** - if live fails, cut to dated transcript (never invent).

Record: Game Bar or OBS; store under `releases/.../demos/`. Prefer user-toggled record for reliability.

---

## 4. Numbers rule

- Only **dated** corpus / doctor / healthz figures.  
- Separate headlines: cache hit | cost-basis | diet | avoid | fold-demo.  
- Pre-revenue: say pre-revenue; do not invent MRR.  
- Prices: tokens-first peg `1 token = $0.01` unless product SoT says otherwise.

---

## 5. Vision always

Every pack's A6/A7 opens with the vision line for that product, then proof:

- **ArN:** Product OS for agents and the humans who run them - powered by PSI.  
- **PSI:** Persistent Super Intelligence - thrift + memory that drives tokens-per-task down.  
- **CuNi:** Exact or refuse - one trunk, seven arms, 53 seats.  
- **Rider:** Identity seats / JWKS / open ride.

---

## 6. Sign-off

| Role | Signs |
|---|---|
| Builder | Artifacts A1-A10 present |
| Operator | Surface matrix rows for this ship |
| Corey | Exact-word go for irreversible post/deploy |

Stamp: `FULL-TREATMENT YYYY-MM-DD | <product> | <version> | GO|HOLD`

---

## 7. Quick commands

```powershell
# Fresh screenshots into today's pack
python $env:TEMP\capture_full_treatment.py   # or scripts/capture-release-shots.py when committed

# Pack location
explorer $env:USERPROFILE\Documents\lab-full-treatment-assets
explorer $env:USERPROFILE\Documents\releases
```

Workflow: `/full-treatment` (see `.grok/workflows/full-treatment.rhai`).

---

## 8. Current baseline assets (2026-12-03/04)

| Path | Contents |
|---|---|
| `Documents/lab-full-treatment-assets/` | Live screenshots (ArN, PSI, Rider, CuNi, HQ, lab) |
| `Documents/carta-arn-upload-pack/` | ArN pitch PPTX + blurb + Show HN md |
| `Documents/SlidPhi-ArN-PSI-Investor-Pitch-2026-12-03.pptx` | Investor deck |
| `Documents/arn-showhn-2026-12-03.md` | HN paste pack |
| `psi/HN-SHOWHN.md` | `psi/SELL-KIT.md` | PSI Show HN / sell kit |
| `docs/products/conductor/demo/` | Gold-standard demo checklist pattern |

Refresh screenshots on every version bump - do not reuse stale shots as "new."
