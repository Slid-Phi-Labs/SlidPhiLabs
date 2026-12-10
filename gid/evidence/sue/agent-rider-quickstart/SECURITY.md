# Security notes - agent-rider-quickstart

Product: **agent-rider-quickstart** (path ../Agent-Rider/packages/agent-rider-quickstart). SUE-ATTACK 1hr evidence stamp 2026-11-29.

## Threats and mitigations

1. **Secret leakage** - keys in repo or logs. Mitigation: env/vault only; dummy fixtures; fail closed without key.
2. **Unauthorized mutate** - open write surfaces. Mitigation: Bearer/rider/warrant/session; 401/403 or documented anon seat plus require-auth flag.
3. **Dependency / supply chain** - bad lock or http deps. Mitigation: lockfile; HTTPS registries; review upgrades.
4. **Cross-tenant or agent exfil** - HQ/settings/memory leak. Mitigation: least privilege; no tokens in public chat.
5. **False prove** - claiming green without a run. Mitigation: honest secure.md transcript; blocked toolchains stay blocked.

## Auth path

Mutating surfaces for **agent-rider-quickstart** fail closed without credentials unless an explicit local-anon seat is documented.

Owner: SUE-ATTACK tandem. Support: corey@slidphilabs.com.
