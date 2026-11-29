# Solo-builder partnership outreach

## Done
- **100 builders** with X handles, product notes, PSI/Rider fit, tier
- **Partnership DM copy** (PSI / Rider / both templates)
- **Tracking CSV** (`status` column: pending → sent | failed | dm_closed | not_found)

## Files
| File | Purpose |
|------|---------|
| `solo-builders-100.csv` | Master list + live status |
| `solo-builders-100.md` | Readable index |
| `solo-builders-100.json` | Machine-readable |
| `partnership-dm.md` | Message templates + follow-up |

## Contact status (2026-11-28)
**0 / 100 sent.** Headed Chrome CDP attached successfully, but the Default profile is **not signed into X** (landing page: Continue with Google / phone). Outreach aborted after login wait.

## Resume (when signed into X in that Chrome)
1. Keep Chrome open with remote debugging (or relaunch):
   ```
   & "C:\Program Files\Google\Chrome\Application\chrome.exe" --remote-debugging-port=9223 --user-data-dir="$env:LOCALAPPDATA\Google\Chrome\User Data" --profile-directory=Default https://x.com/home
   ```
2. Sign into X in that window.
3. Run:
   ```
   python C:\Users\ptasz\AppData\Local\Temp\solo-builders\x_dm_outreach_cdp.py 100 1
   ```
4. Watch `%TEMP%\solo-builders\outreach-log.jsonl` and the CSV `status` column.

Pacing: ~30–45s between DMs. Personalized opener uses name + product from the list. Lead product: **PSI**, then Agent Rider. From: Slid Phi Labs Inc / Corey.
