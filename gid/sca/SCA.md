# SCA - software composition analysis (post-saturation scoreboard, 2026-11-29)

Authority: `gid/rubric-contract.md` (separation, evidence, gates adapted
verbatim), `gid/products.registry.json` (50 products). GID=hygiene and
SUE=excellence saturate at 100 and never see dependency composition; SCA
measures only that. **Separate 0-100 + PASS/WARN/FAIL forever; never
blended** with GID/SUE/LIVE/PROVE/TASK, no mega-score. Fence: `gid/sca/`
only; never edits `gid.py`, `sue.py`, existing standings, registry, or
product source/lockfiles. Score-only, stdlib-only, no network, no installs.

Checker: `python gid/sca/sca.py [--product NAME] [--score-only]`
(exit 0 = ran, 2 = usage/config error). Outputs: `SCA-STANDINGS.md`,
`sca-standings.jsonl` (contract sec6 row schema, name adapted for this
track; append-only, `rubric:"SCA"`, `vuln_coverage` added), `evidence/`.

## What counts as inventory

Per product (registry `name`+`path`): manifests in the product dir; if
none, the **first ancestor <=4 up** containing any manifest (shared
manifests are named in evidence - e.g. the many `docs/site/api/lib`
products are scored on the shared `docs/site` manifest set, honestly
identical). No recursive crawl: subdir manifests of a product are out of
scope (that subdir is its own registry product when it matters).

| Ecosystem | Manifest (direct deps) | Lockfile (transitive count) |
|---|---|---|
| npm | `package.json`: `dependencies`+`peer`+`optional` = direct; `devDependencies` counted separately, not scored for lock coverage | `package-lock.json` (`packages` v2/v3 or `dependencies` v1); locked = entries - root |
| Cargo | `Cargo.toml`: `[dependencies]`+`[build-dependencies]`; `workspace.dependencies` checked for S-4 only | `Cargo.lock`: `[[package]]` count |
| Python | `requirements.txt` lines + `pyproject.toml` `project.dependencies` | `poetry.lock`/`uv.lock`/`Pipfile.lock`, or `requirements.txt` with **every** line `==`-pinned (lock-equivalent) |

Non-registry sources (S-4): npm `git+...`/`git:`/`github:`/`http(s)://`
tarball/`file:`/`link:`/path; Cargo `git=` deps; Python URL/`git+`/`-e`,
`tool.uv.sources` git/path. **Internal** (listed, not failed): npm
`workspace:` and Cargo `path=` deps - monorepo-internal by construction.
Non-HTTPS (`http://`) is flagged by the same rule.

License flags (S-5): product `license` field or `LICENSE*` file in the
manifest dir; copyleft (`GPL`/`AGPL`) among dep licenses present in
`package-lock.json` metadata = FAIL - except SPDX `GPL OR <other>`,
which offers a non-copyleft choice and is only noted. The lock's root
(`""`) entry is the product itself, never counted as a dep. Cargo.lock/Python carry no license
data offline -> product-license-only pass is `documented`, capped at 50%.

Lock "freshness" is scored as **coverage** (S-3: every registry direct
dep present in the lock), not mtime - checkout mtimes are meaningless.
Secret-pattern scan runs over opened manifests only, reported as
`file:line` + variable name in `evidence/`/standings; values and URL
userinfo are redacted and never written.

## Checks (sum = 100)

| ID | Pts | Critical | Pass condition | Evidence |
|---|---|---|---|---|
| S-1 inventory | 20 | yes | Manifest set found & parsed (or measured zero-dep: none in dir + 4 ancestors); unparseable = UNVERIFIED | measured |
| S-2 lockfile presence | 20 | yes | Every ecosystem with direct deps has a lockfile/lock-equivalent; zero-dep = PASS | measured |
| S-3 lock coverage | 15 | no | All registry direct deps present in lock entries (name-normalized) | measured |
| S-4 non-registry sources | 20 | yes | No flagged source (see above); internal workspace/path listed, allowed | measured |
| S-5 license flags | 10 | no | License declared/filed and no copyleft in available dep license data | measured, or documented (<=50%) when dep licenses unavailable |
| S-6 known vulns | 15 | no | Clean result from an offline advisory source | **UNVERIFIED this run** |

S-6 advisory status (checked 2026-11-29, `Get-Command`): `pip-audit`,
`osv-scanner`, `trivy`, `syft`, `grype`, `cargo-audit`, `snyk` absent;
`npm`/`cargo` present but their audit paths are online / out of the
read-only GET/HEAD lab-probe scope, and `audit fix` / installs are
forbidden. Therefore S-6 = UNVERIFIED (0 pts, non-critical) and
`vuln_coverage: UNVERIFIED` in every row - **no CVE result is invented**.
Consequence, by design: max score 85 and max gate WARN until an offline
advisory DB exists. SCA never saturates silently.

## Gates (contract sec4, adapted prefixes only)

`PASS` >=80 with zero critical FAIL/UNVERIFIED and zero UNVERIFIED at all;
`WARN` 50-79 or any non-critical UNVERIFIED (S-6 makes WARN the current
ceiling); `FAIL` <50 or any critical FAIL/UNVERIFIED. Standings show
`score (verified n/6)`. Evidence kinds: `measured`=full, `documented`=
<=50% rounded down, `unavailable`=UNVERIFIED/0 with reason.

Known limits: no transitive source/license analysis beyond lock metadata;
yarn/pnpm locks, `setup.py`, Deno, Go not parsed (absent from registry
scope at first run - npm/Cargo/Python cover all 50 surveyed products);
products sharing an ancestor manifest share its score.
