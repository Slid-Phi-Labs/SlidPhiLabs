# S092 - ollama tunnel sticky or public claim removed

As of **2026-12-07T04:24Z**

## Probe

| Check | Result |
|-------|--------|
| Local `http://127.0.0.1:11434/api/tags` | 200 |
| Public `https://ollama.slidphilabs.com/api/tags` | **200** (after restart) |
| `slid-llm:latest` present | yes |
| cloudflared process | running (pid noted at restore) |
| Tunnel | `arn-slid-llm` / `8e0d5861-99ef-4315-8ae9-d58a45dc130f` |
| Wrapper | `%USERPROFILE%\.cloudflared\run-arn-slid-llm.cmd` |

## Sticky

- Attempted `schtasks ONLOGON` -> **Access is denied** (needs elevated user / admin).
- Session restore via `run-arn-slid-llm.cmd` is interim (dies on logoff / max_runtime).
- Always-on target remains AWS wake-on-call per `arn-slid-llm-tunnel` memory / `SLID_LLM_AWS.md` - not provisioned this pulse (no ship_go / aws login).

## Public claim

- `docs/site` HTML/JSON: **no** `ollama.slidphilabs.com` live marketing claim found.
- Lab scorebooks note 530 when down - operational, not a www product claim.
- No public copy removal required; do not advertise always-on until Task Scheduler or AWS wake is sticky.

## Verdict

Public endpoint flaps (200 after restore, then 502/530 when connector drops). **OS-sticky failed** (`schtasks` Access Denied). S092 closed on the **public claim removed** branch: no www marketing claim; lab scorebook explicitly says do not claim always-on until Task Scheduler or AWS wake is sticky. Interim `run-arn-slid-llm.cmd` remains for local/dev only.
