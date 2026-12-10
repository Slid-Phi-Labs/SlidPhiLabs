# Outreach - targeting & comms (Slid Phi Labs)

**Draft-only rule:** do not send email, X DM, LinkedIn InMail, or social pins unless Corey explicitly says send. Historical send logs stay as records.

**Email accuracy rule (2026-12-08):** verify every inbox on a live company page before send. No guessed `hello@` / `support@` / `team@`. Prefer a shorter verified list over volume. Full gate: `EMAIL-VERIFY-GATE.md`.

**Contact ledger:** every outbound goes in `CONTACT-LEDGER.csv` (who / when / channel / pack / status). Default cool-down 30 days per contact, 14 days per company. See `CONTACT-LEDGER.md`.

**Product frame for all new copy:** ArN (product OS) -> PSI (thrift/memory engine) -> Rider -> CuNi (exactness). Prices **tokens first**: `N tokens ($X)`, peg `1 token = $0.01`. Cite `https://www.slidphilabs.com/llms.txt` / `pricing.json` when unsure. No live production users; no Fly PQ; no invented traction.

## Pack index

| Pack | Files | Status (2026-12-08) |
|------|-------|---------------------|
| **Contact ledger** | `CONTACT-LEDGER.csv`, `CONTACT-LEDGER.md` | Cross-pack who/when; check before every wave |
| **Email verify gate** | `EMAIL-VERIFY-GATE.md` | Required before email blast |
| **Sandbox partnership 75** | `sandbox-partnership-75.csv`, `sandbox-partnership-inquiry.md`, `sandbox-partnership-send-log-2026-12-08.md` | Blast done: 75 API-accepted From corey@; bounce watch ongoing |
| **AI VC funds 50** | `ai-vc-funds-50.csv` / `.md` / `ai-vc-funds-README.md`, `ai-vc-send-log-2026-12-03.md` | Blast done: sent 37 | bounced 3 | no_email 9 | skipped_lp 1 |
| **SBL Solo Builders Guild 50** | `sbl-solo-builders-guild-50.csv`, `sbl-guild-pitch.md`, `sbl-outreach-dm.md`, `sbl-outreach-README.md` | **0 sent** - draft only |
| **Solo builders 100** (PSI/Rider partnership) | `solo-builders-100.csv` / `.md` / `.json`, `partnership-dm.md` | **0 / 100 sent** - X login wall 2026-11-28 |
| **PSI LinkedIn InMail 32** | `psi-linkedin-inmail-32.md` | 17 sent; paused 2026-12-01 |
| **PSI LinkedIn associates 10** | `psi-linkedin-next10-associates.md` | 10/10 sent |
| **ArN / CuNi pin drafts** | `arn-cuni-pin-drafts-2026-12-06.md` | Owner paste; **not posted** |
| **Go.ai pilot / internship** | `go-ai-pilot-internship.md` | Historical send record + supersession notes |
| **Super Protocol credits** | `super-protocol-startups.md` | Submitted 2026-11-28; follow-up stale - re-check inbox |

Rollup: `STATUS.md`. Betterment seal: `BETTERMENT-OUTREACH-20.md`.

## Channels

| Channel | From / how |
|---------|------------|
| Email | `corey@slidphilabs.com` only |
| X organic / pin | @SlidPhiLabs - owner paste unless Corey authorizes API |
| X DM | Headed Chrome CDP only after Corey says send + signed-in session |
| LinkedIn InMail | Credits + owner paste; re-verify identity before spend |

## X CDP resume (send only when authorized)

1. Chrome with `--remote-debugging-port=9223` and Default profile signed into X.
2. Point scripts at the CSV for that wave (`sbl-solo-builders-guild-50.csv` or `solo-builders-100.csv`).
3. Use matching templates (`sbl-outreach-dm.md` or `partnership-dm.md`) - do not mix packs.
4. Watch `%TEMP%\solo-builders\outreach-log.jsonl` and CSV `status`. Pace ~30-45s between DMs.

## Claims hygiene (every pack)

- Lead ArN -> PSI -> Rider; name CuNi when exactness matters.
- Tokens first on every price.
- Empty ArN workspaces / echo sessions stay ~0% thrift until measured - never invent cache hits.
- Pilot: `https://www.slidphilabs.com/claim` | promo `SPL-ArN-pilot2026` | 2,000 tokens ($20).
- TEACHAiD suspended - do not sell seats.

Owner: Corey | Slid Phi Labs | corey@slidphilabs.com | @SlidPhiLabs
