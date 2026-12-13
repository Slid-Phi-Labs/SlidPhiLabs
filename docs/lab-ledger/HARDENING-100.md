# HARDENING-100 — site Quad door

Date: 2026-12-12. Branch: `betterment/pq-x100`.
Surface: `docs/site` request door.
No push. No Fly.

Pass 0: the public site had no sentinel check. Protected prefixes from `rider-pq-sentinels` were open. Egress to a metadata or loopback host was not refused. Health and the brochure were already anonymous.

This seal is one trust boundary, the site door, with 100 locked decisions in `docs/site/api/lib/pq-sentinels-gate.test.mjs`. It is not 100 commits.

What the node process enforces: TRAFFIC and EDGE.
What it does not do: PASSPORT, SEAL, ML-DSA, or ML-KEM. Those stay in `rider-pq-sentinels`. `module_certificate` is null.

`SITE_PQ_SENTINELS` defaults on. The only bypass is `0`, `false`, `no`, or `off`.

Closed without `x-agent-rider` or `Authorization`: the 18 protected prefixes and their children, including `/mcp`, `/api/pcc`, `/api/warrant`, and the `/v1/...` alias of a protected `/api/...` door.

Open with no credential: `/healthz`, `/api/health`, `/health`, `/llms.txt`, `/robots.txt`, `/.well-known/jwks.json`, and the public pages.

EDGE refuses loopback, link-local, metadata, `.local`, `.internal`, and `.localhost` before a toll or lab-agent fetch. A bad path (`..`, null, backslash) is refused.

Measure: `node --test api/lib/pq-sentinels-gate.test.mjs` — pass.
