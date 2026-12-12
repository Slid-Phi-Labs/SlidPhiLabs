# Security notes - lab-dashboard

Product: **lab-dashboard** (lab-board/dashboard). SUE-ATTACK Wave A honesty rewrite 2026-12-01 (lab betterment x10).

## Threats and mitigations

1. **Secret leakage** - API keys or tokens committed or logged.  
   *Mitigation:* load secrets from env/vault only; tests use dummies; fail closed if a required key is missing.

2. **Unauthorized mutate on a public host** - stranger calls write/admin surfaces.  
   *Mitigation (current lab mode):* this dashboard is an **open local lab seat**. `POST /lanes/claim|release|done` accepts known crew names (`muse` / `tandem` / `grok`) with **no Bearer / rider / warrant check**. Do not expose the process to the public internet without adding auth. Optional Clerk flag (when set) is the production path; until then treat as localhost-only.

3. **Supply-chain / dependency abuse** - compromised lockfile or http:// deps.  
   *Mitigation:* lockfile present where applicable; prefer HTTPS registries; review upgrades.

4. **Data exfil via agents** - agent memory or HQ settings leak customer context.  
   *Mitigation:* least privilege; no secrets in chat; PSI/HQ tokens never pasted into public channels.

5. **Prove theater** - claiming green EXEC without a real run.  
   *Mitigation:* record honest prove in `gid/evidence/sue/lab-dashboard/secure.md`; blocked toolchains stay blocked in writing.

## Auth path

**Lab / default:** anonymous local seat - mutate endpoints trust crew name strings only.  
**Production:** require Clerk (or equivalent) before binding a public port; missing credentials must 401/403.  
Do not claim Bearer/rider/warrant gates unless `server.mjs` implements them.

## Owner

SUE-ATTACK tandem (muse even / grok odd). Support: corey@slidphilabs.com / lab board.
