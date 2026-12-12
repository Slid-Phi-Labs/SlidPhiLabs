# SBL Solo Builders Guild - outreach pack (resume)

## Draft-only rule

**Never send** emails or X DMs unless Corey explicitly says send.  
This pack is drafts + a curated list only. Prior solo-builder CDP run (2026-11-28) aborted: Default Chrome profile was **not signed into X**. Do not auto-resume sends.

## Files

| File | Purpose |
|------|---------|
| `sbl-solo-builders-guild-50.csv` | 50 targets: name, handle_url, platform, niche, why_fit, status, notes |
| `sbl-guild-pitch.md` | Guild concept - what it is / is not; first ask = interest |
| `sbl-outreach-dm.md` | X DM + email templates (collab **and** GUILD gauge) |
| `sbl-outreach-README.md` | This resume guide |

Temp copies (for CDP scripts folder): `%TEMP%\solo-builders\` - same four filenames.

Related prior pack (do not confuse): `solo-builders-100.csv`, `partnership-dm.md`, master `README.md` index (PSI/Rider partnership wave; 0/100 sent).

## Channels

| Channel | When | From / how |
|---------|------|------------|
| **Email** | Preferred first send when address known | `corey@slidphilabs.com` only |
| **X DM** | When handle is primary contact | Headed Chrome CDP **only when Corey says send** |
| LinkedIn / GitHub / web | Listed in CSV `platform` for research; not default send | Manual if Corey asks |

**Recommended first send channel:** **X DM** for this list (almost all rows are `platform=x` and lack email). Use Template A from `sbl-outreach-dm.md`. Fall back to email Template C only when you have a real address - do not invent ones.

## Status column workflow

CSV `status` values:

- `pending` - not contacted
- `sent` - message delivered
- `failed` - send error / retry later
- `dm_closed` - DMs closed; do not force
- `not_found` - handle dead / wrong person
- `guild_yes` / `guild_later` / `collab_only` - optional after reply

Update the CSV after each attempt. Do not invent reply history.

## Pace (if Corey authorizes send)

- X DM via CDP: ~30-45s between messages; stop on login wall
- Email: one-at-a-time; no bulk BCC
- Personalize `{first}` + `{product}` every time
- Cap first wave at ~10-15, then pause for replies

## X CDP resume (only after Corey says send + signed-in session)

1. Chrome with remote debugging + Default profile signed into X (see master `README.md`).
2. Point scripts at `sbl-solo-builders-guild-50.csv` + copy from `sbl-outreach-dm.md` - **do not** reuse old PSI-only partnership templates blindly.
3. Watch `%TEMP%\solo-builders\outreach-log.jsonl` and CSV `status`.

## Claims hygiene

- Lead ArN -> PSI -> Rider; CuNi when exactness matters
- No live production users yet - say so if product comes up
- No Fly PQ, revenue, or fake seat counts
- Prices tokens first if quoted
- Optional soft CTA: slidphilabs.com/claim (pilot 2,000 tokens ($20))
- Guild ask is interest only: reply **GUILD**

## Owner

Corey / Slid Phi Labs | corey@slidphilabs.com | @SlidPhiLabs  
Pack drafted 2026-12-03. **0 sent.** Betterment hygiene 2026-12-07.
