# Tuesday Takeover Report - Slid Phi Labs
**Week of:** 2026-12-08 (Tuesday)
**Prepared for:** Corey Ptaszenski
**Scope:** Public + private + ops + GTM + funding (no invented ARR)

---

## 0. Executive snapshot

| Lens | Status |
|------|--------|
| Legal | Slid Phi Labs, Inc. (DE C-corp); file 10826980; UEI Q8GZPLANZ1Z4; EIN offline only |
| HQ | 606 Hanover Ave, Cherry Hill, NJ 08002 |
| Contact | corey@slidphilabs.com |
| Product lead order | **1 ArN** product OS -> **2 CuNi** exactness |
| Meter SoT | 1 token = $0.01; ArN/PSI Team Meter **7,900 tokens ($79)/seat/mo** |
| Live core | ArN 0.9.8-os healthz 200; www health 200; Rider API 200; CuNi Studio 200; AwLPay 200 |
| Site chrome | Homepage title ASCII: `Slid Phi Labs - ArN OS + CuNi` (moji cleaned today) |
| SOLIDIFY-100 | **89 done / 10 blocked / 1 open** (S100 scoreboard) |
| Honesty | Pre-production customers; lab readings only; no invented ARR |

**This week's headline wins**
1. Okta preliminary ISV/tech handshake (Charlie Webb) - integration moving despite AE reassignment
2. Sandbox/partnership email wave 75 (accuracy lesson + ledger)
3. ASCII/mojibake cleanup shipped (#191, #192); homepage clean live
4. Better_Loop public push (X live; blog ecosystem updated)
5. Go.ai courtesy emails sent (Mariano + Kaitlyn)

**This week's friction**
1. Partnership blast wrong-inbox / pass-along noise -> verify-gate + cool-downs locked
2. LinkedIn automation blocked on login; Chrome kill disrupted owner work (rule: never kill Chrome without go)
3. npm registry mutations still blocked (no 2FA / OTP)
4. Show HN x2 + NSF still owner-gated
5. CuNi Kingdom forge PRs still open (#14, #15)

---

## 1. Entity / private admin

| Item | State |
|------|-------|
| Delaware C-corp | Live |
| Stripe Atlas | acct present (vault) |
| SAM.gov UEI | Q8GZPLANZ1Z4 |
| EIN | Offline vault only - not in git/memory bodies |
| Gmail ops | corey@slidphilabs.com (lab sends) |
| AWS | help_level HIGH; Region from AWS Settings |
| Fly CLI | Prefer default ceedotrock token; clear bad User FLY_API_TOKEN |

---

## 2. Product OS and engines (public live)

### ArN (lead) - https://spl-arn.fly.dev
- Version **0.9.8-os**; healthz **200**
- Engines advertised live: MCP, A2A, AG-UI, MandateChain, Warrant, Tollkeeper, Interlink, Gateway/BYO LLM, HITL, Ops, Meter thrift, Persist memory, AgentHQ, Passport
- PQ Quad flags on: PASSPORT / TRAFFIC / SEAL / EDGE
- SSO mode still **local mock** (honest gap for Okta Track A)
- Pilot soft CTA: /claim · SPL-ArN-pilot2026 · 2,000 tokens ($20)
- Show HN paste staged; **owner must post** (S079 blocked)

### CuNi (co-lead)
- Studio https://spl-cuni-studio.fly.dev/health **200**
- Open PRs: #14 betterment x57; #15 Kingdom of CuNi (`cuni in` + universal ingest) - forge not fully merged
- Exact-or-refuse positioning; Kingdom vision = large coding binary / any-language ingest

### PSI / PERsiST
- Shop surface: https://www.slidphilabs.com/persist
- Meter book: 7,900 ($79)/seat; Org $199; Embed $990/product/yr (tokens-first in public copy)
- Show HN paste ready at psi/HN-SHOWHN.md - **owner post** (S080 blocked)

### Rider
- spl-agentrider /api/health **200**; PQ TRAFFIC on unauth DM
- npm `agentrider` leak still on SOLIDIFY blocked list (S044/S073)

### Other live
- AwLPay health 200
- Site API health 200; homepage ASCII clean
- ollama public tunnel: historically flaky - do not claim always-on

---

## 3. Better_Loop (product + narrative)

| Channel | State |
|---------|-------|
| Repo | https://github.com/ceedot-rock/betterment-loop (0.3.1) |
| Seat | 2,500 tokens ($25)/mo or 25,000 ($250)/yr |
| X | **Posted** https://x.com/SlidPhiLabs/status/2130414948547207172 |
| LinkedIn | Paste-ready only (owner paste); automation stopped after Chrome kill incident |
| Lab blog | Live blog.json shows BetterLoop-related post `2026-12-08-betterloop-pocketledger`; slug `/blog/2026-12-08-better-loop` returned 404 at probe time - confirm Fly path / which HTML won |
| Dogfood | Used across ArN, CuNi, site, outreach betterments |

Loop in one line: audit -> one fix -> measure -> journal -> seal.

---

## 4. GTM / outreach (this week)

### Contact accounting
- Ledger: `docs/outreach/CONTACT-LEDGER.csv` - **82 rows** (73 sent / 9 bounced)
- Cool-downs: 30d same contact+channel; 14d same company
- Verify gate: `EMAIL-VERIFY-GATE.md` - no guessed hello@/support@

### Waves
| Pack | Sent | Notes |
|------|------|-------|
| Sandbox partnership 75 | 75 API-accepted; ~9 hard bounces early | Wrong-desk replies -> process fix |
| AI VC 50 | 37 sent historically | No re-blast without go |
| LinkedIn InMail 32 | 17 sent | ~11 credits left; paused |
| Associates 10 | 10 done | Incl. Meta Mindy |
| Meta Santosh | InMail Dec 1 | Courtesy reply not sent (LinkedIn login) |
| Go.ai | Courtesy **sent** Mariano + Kaitlyn Dec 8 | Watch replies |
| SBL guild 50 / Solo 100 | 0 | Draft-only until go |
| ArN/CuNi X pins | Drafts only | S085 blocked |

### Okta (private commercial)
- Preliminary ISV/tech deal with Charlie Webb (BDR / gatekeeper)
- Cherry Hill AE reassigned; integration **continues**
- Follow-up email sent with HQ address + 19 questions
- Track A preferred: OIDC SSO into ArN first (OIN path)
- Not a signed reseller paper yet

---

## 5. Shipping / engineering this week

| Ship | Result |
|------|--------|
| PR #191 ASCII mojibake cleanup | Merged + Fly |
| PR #192 English ASCII site/outreach | Merged + Fly |
| PR #193 Better_Loop blog | Merged; deploy success; verify public URL |
| Homepage | Title/middot clean live |
| CuNi #14 / #15 | Still open |
| npm deprecate/unpublish/publish @slidphi/sdk | **Deferred** - no authenticator / OTP |

---

## 6. Funding / programs

| Track | State |
|-------|-------|
| Pitch Protocol | Submitted 2026-12-01; ask $2.5M pre-seed; wait partners |
| NSF 26-510 Project Pitch | Draft ready; submit blocked on MyWork/captcha (S084) |
| Super Protocol $5k credits | Submitted 2026-11-28; watch inbox |
| YC W27 late | Late apps still accepted; growth reframe ArN+PSI+CuNi |
| Verizon/LISC etc. | See funding-applications memory |

---

## 7. SOLIDIFY-100 scoreboard

**89 done | 10 blocked | 1 open**

Blocked (owner/auth gated):
- S044/S073-S077 npm leak/deprecate/org/token
- S079/S080 Show HN ArN + PSI
- S084 NSF pitch
- S085 LinkedIn/X pin ArN then CuNi
Open: S100 (100/100 scoreboard)

---

## 8. Risks / honesty board

1. **GTM quality > volume** - sandbox wave taught verify-first
2. **Okta** - keep Charlie warm; do Track A spike without waiting forever on AE
3. **npm** - set up 2FA or granular token before claiming clean registry
4. **Show HN** - highest leverage owner clicks still sitting
5. **CuNi Kingdom** - vision strong; merge/forge still incomplete
6. **No ARR invented** - still pre-production customers
7. **Agent ops** - never kill owner Chrome without explicit restart go

---

## 9. Recommended Tuesday takeover order (owner)

1. Confirm Okta Charlie reply / AE name; greenlight Track A OIDC spike if wanted
2. Post Show HN ArN (then PSI) from staged pastes
3. Paste LinkedIn Better_Loop (file ready) + optional X pin ArN->CuNi
4. npm 2FA or granular token -> finish S044/S073-S077
5. NSF MyWork login + captcha
6. Review CuNi PR #15 Kingdom merge go
7. Bounce re-scan sandbox; verified-only top-ups only

---

## 10. Links

- Site: https://www.slidphilabs.com
- ArN: https://spl-arn.fly.dev
- Persist/PSI shop: https://www.slidphilabs.com/persist
- Better_Loop repo: https://github.com/ceedot-rock/betterment-loop
- X post: https://x.com/SlidPhiLabs/status/2130414948547207172
- Outreach SoT: `SlidPhiLabs/docs/outreach/STATUS.md` + CONTACT-LEDGER.csv
- SOLIDIFY: `docs/lab-ledger/SOLIDIFY-100.json`

---
*Generated 2026-12-08 from live probes + lab memory + outreach ledgers. Facts that were not re-probed this hour are marked historical.*