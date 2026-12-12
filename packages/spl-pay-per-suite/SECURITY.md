# Security notes - spl-pay-per-suite

Product: **spl-pay-per-suite** (packages/spl-pay-per-suite). SUE-ATTACK Wave A (lab stamp 2026-11-29).

## Threats and mitigations

1. **Secret leakage** - API keys or tokens committed or logged.  
   *Mitigation:* load secrets from env/vault only; tests use dummies; fail closed if key missing (no charge / no open mutate).

2. **Unauthorized mutate** - stranger calls write/admin surfaces.  
   *Mitigation:* Bearer / rider / warrant / session checks; missing creds -> 401/403 or documented local-anon seat with explicit flag.

3. **Supply-chain / dependency abuse** - compromised lockfile or http:// deps.  
   *Mitigation:* lockfile present where applicable; prefer HTTPS registries; review upgrades.

4. **Data exfil via agents** - agent memory or HQ settings leak customer context.  
   *Mitigation:* least privilege; no secrets in chat; PSI/HQ tokens never pasted into public channels.

5. **Prove theater** - claiming green EXEC without a real run.  
   *Mitigation:* record honest prove in \gid/evidence/sue/spl-pay-per-suite/secure.md\; blocked toolchains stay blocked in writing.

## Auth path

Mutating surfaces for **spl-pay-per-suite** must fail closed without credentials, or document the anonymous local seat and how to require auth in production.

## Owner

SUE-ATTACK tandem (muse even / grok odd). Support: corey@slidphilabs.com / lab board.
