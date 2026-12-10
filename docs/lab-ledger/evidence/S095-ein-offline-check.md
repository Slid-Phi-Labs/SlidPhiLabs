# S095 - SECRETS_VAULT / vault.env EIN offline check

Paths-only audit **2026-12-07**. **No EIN digits in this file.**

## Paths

| Path | Exists | Role |
|------|--------|------|
| `%USERPROFILE%\.slidphi\vault.env` | yes | offline exports (`SLIDPHI_EIN` name present) |
| `%USERPROFILE%\.vault\vault.ps1` | yes | DPAPI vault API |
| `%USERPROFILE%\.vault\secrets.json` | yes | DPAPI ciphertext store |
| `SLIDphiAGENT/SECRETS_VAULT.md` | yes (tracked) | **names/locations only** |

## Git / SoT

- `vault.env` lives **outside** repo trees (not a tracked path).
- `SECRETS_VAULT.md` tracked; raw `\d{2}-\d{7}` EIN pattern count: **0**.
- `lab-form-router/sot.json`: no `\d{2}-\d{7}` EIN pattern found in scan.

## Named export keys in vault.env (names only)

`SLIDPHI_PRIMARY_EMAIL`, `SLIDPHI_ALT_GMAIL`, `SLIDPHI_MS_EMAIL`, `SLIDPHI_DEFAULT_PASS`, `RIDER_MCP_URL`, `PSI_ROOT`, `SLIDPHI_AGENT_ROOT`, `SLIDPHI_CDP_URL`, `SLIDPHI_EIN`, `SLIDPHI_UEI`, `SLIDPHI_DELAWARE_FILE`, `SLIDPHI_STRIPE_ATLAS_ACCT`, `SLIDPHI_ORG`

## Verdict

EIN offline posture **OK** for solidify: digits stay in vault/offline env; docs use names/locations; no EIN pattern in SECRETS_VAULT or scanned sot.json.
