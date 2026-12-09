# Rest betterment loop x47 - seal (2026-12-08)

Scope: Rest surfaces only (packages, repos, SDKs, npm, Fly/IDE/IP/Funding rows).
Harness: `betterment_loop.py` in SlidPhiLabs, branch `betterment/rest-x47`,
base `977736ce`. Baseline bench: lab 860.2 / Rest 683.2 / utf16 0.
Pre-loop remediation (not numbered): canonical price figures restored on
homepage + pricing page (`check-prices` PASS 59), deployed, live-verified.

| # | Pass | Evidence |
|---:|---|---|
| 01-04 | package repository/homepage/license fields (phi-rest, db, cuni-api, rider-api) | metadata complete |
| 05 | Agent-Rider root package identity | named private root, `c61246e` |
| 06 | teachaid package metadata | private app flag, `ea78b72` |
| 07 | blokz package identity + version | `20f6e61` |
| 08 | slidphi-mcp-services repository/homepage | `158242f` |
| 09 | shard-tsdb package-lock generated | audit 0, `6cc7366` |
| 10 | residual-governance source restored from own npm tarball; stale vercel.app URL fixed; stub contract tests 2/2; 0.1.2 prep | pack clean; publish still OTP-gated |
| 11 | @slidphi/agent-rider README version truth | npm 0.1.0 vs checkout 0.1.1 stated, `93ed16f` |
| 12 | spl-acn README version truth | repo 0.3.1 vs npm 0.1.0 stated, `c1799d8` |
| 13 | shard-zip real round-trip tests | 3/3 (ints, bytes, compression ratio), `fac7bae` |
| 14 | shard-tsdb integer semantics documented + integer example | `fc534d3` (bug fix itself landed in Rest sprint) |
| 15 | warrant-crossmint receipt-chain pytest + untrack pyc | 4 passed (admit/replay/tamper/skip), `82324bd` |
| 16 | PCC C tests rebuild doc | zig cc commands in tests/README, `a14815e` |
| 17 | hardening-loop suite | 4 passed - verified |
| 18 | SLIDphiAGENT COMMS validator + correction post 29 | duplicate post 13 documented as 13a/13b; gate green, `a26db99` |
| 19 | AgentBibleCodec docs validator | 53 files OK (license/templates exempt), `2f2b24e` |
| 20 | QQC/CDDG desk index | IP-MATH-INDEX.md: no desk folder exists; artifacts located, provisionals not granted |
| 21 | NSF redacted packet checklist | 8 sections present; identifiers never printed |
| 22 | lab-form-router refusal asserts | lookalike-host + unknown-field refusals pinned (local-only dir) |
| 23 | .agents skills frontmatter validation | 96/96 valid - no fix needed |
| 24 | spl-l33tsaas surface identified | "tool supermarket for builders and agents", 200 |
| 25 | rozgar surface identified | Rozgar title live, 200 (noted in Fleet-3 addendum below) |
| 26 | retired Fly refs sweep | only intentional status-page retired section remains |
| 27 | site npm claims sweep | spl-pay-per-suite + json-chamber-mcp registry-verified; bin present |
| 28-31 | pack dry-runs (pps, model-pay, agent-rider, spl-acn) | 15/10/8/14 files, no junk (agent-rider selftest ships by design) |
| 32 | @slidphi/sdk error-path tests | missing_tool throw + malformed-token refusal pinned; SDK suite 10/10 |
| 33-35 | db/rider-api/cuni-api README snippets | db has no JS blocks; rider-api + cuni-api snippets syntax-clean |
| 36 | gitdepot monitor scripts syntax | `bash -n` OK on committed blobs |
| 37 | gitdepot members.example.json + Docker seed step (GAP-DEP-001) | clean-clone build unblocked honestly, `b16637a` |
| 38 | agent.js TeachAid status truth | app live vs product suspended separated; deployed with this seal |
| 39 | RiderVerse settle selftest | xpay 503 outage tolerated, auth contract kept; 11/11 pass, `f77de4b` |
| 40 | spl-acn quickstart executes | live card fetch ok:true, 106 tools |
| 41 | unity-pqc-cuni example | dropin_sample exit 0, allowlist ok |
| 42 | rider-pq-sentinels gate_probe | 5/5 gates pass |
| 43 | pathways installers verified | py_compile + bash -n clean; README usage (local-only dir) |
| 44 | lab-depot inventory v2 | 17 folders with sizes + largest files (local-only dir) |
| 45 | psi docs-source drift fix | README pair byte-identical again, `7057f56` |
| 46 | root test:packages aggregate | 8 node suites green in one command (59 tests) |
| 47 | score evidence refresh for seal | Rest rows updated in evidence script (below) |

## Score movement

Rest 683.2 -> (see final bench line in LOOP_REPORT / harness seal).
Gains are deliberately modest: metadata, tests, and honesty fixes move
Depth/Clarity on individual rows, not the weighted lab total by much.
Still gated and untouched: npm OTP publishes/deprecations (SDK 0.2.0,
residual 0.1.2, agent-rider 0.1.1, spl-acn 0.3.1, shard-zip deprecate),
NSF submission, product-or-archive decisions, Fly org CLI access.

## Fleet addendum (passes 24-25)

spl-l33tsaas serves "L33tSaaS - a tool supermarket for builders and
agents"; rozgar-ceedot serves "Rozgar". Both 200 today, both stay
non-core in the Fly rollup.
