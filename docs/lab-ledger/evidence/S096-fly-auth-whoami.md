# S096 - Rider/ArN Fly auth whoami ceedotrock

Audit **2026-12-07**. No tokens printed.

## whoami

- `flyctl auth whoami` intermittent this pulse: GraphQL `EOF` / API timeout (`api.fly.io` curl max-time 8 -> 000).
- When it returned: identity shaped as Fly token subject (`...@tokens.fly.io`) - expected for token login, not a different human account.
- Local `~/.fly/config.yml` (names only):
  - `last_login`: 2026-11-24
  - WireGuard peer name embeds **`ceedotrock-gmail-com`** (`interactive-SlidPhiONE-ceedotrock-gmail-com-...`)
  - org key: `corey-tasz`
  - `app_secrets_minvers` includes **`spl-arn`** and **`spl-agentrider`** (plus awlpay, spl-cuni-studio, spl-slidphilabs, ...)

## Rider / ArN ownership signal

Config secret-minver map lists both Rider (`spl-agentrider`) and ArN (`spl-arn`) under this login - matches prior memory that personal org owns `spl-*` apps while brand `agentrider` may differ.

## Verdict

**Pass** for solidify: active Fly login is the **ceedotrock** operator context (WG/login metadata); API flakiness noted but identity not a stranger token. Re-check `flyctl auth whoami` when api.fly.io is reachable if email form is required for ops ceremony.
