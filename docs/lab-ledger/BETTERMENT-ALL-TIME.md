# Betterment loop - all-time inventory (compiled 2026-12-07)

Every betterment-loop run found on this machine: seals on disk, loop branches,
and the Nov 2026 programme workup. Pass lines below are extracted verbatim from
each seal (numbered/[DONE]/table rows); branch-only loops list their commit
subjects. Duplicate worktree copies (490 fixtures/uptime, vendor mirrors, TEMP
clones) are deduped to the canonical seal named in each section header.

## Index

| Loop | Seal / record | Extracted pass lines | Status |
|---|---|---:|---|
| python-semver + mem0 programme workup (2026-11-30) | `betterment-loop/WORKUP-2026-11-30.md` | 10 | summary doc; per-pass detail in fork branches/PRs |
| betterment-loop toolkit meta x33 | `betterment-loop/BETTERMENT-33.md` | 35 | landed |
| betterment-loop toolkit meta x3 (seal x36) | `betterment-loop/BETTERMENT-36.md` | 5 | landed |
| ArN x14 | `Agent-Rider-Network/BETTERMENT-14.md` | 16 | landed |
| ArN x22 | `Agent-Rider-Network/BETTERMENT-22.md` | 24 | landed |
| ArN+site x27 | `Agent-Rider-Network/BETTERMENT-27.md` | 30 | landed (490 copies are duplicates) |
| ArN x40 | `Agent-Rider-Network/BETTERMENT-40.md` | 42 | landed |
| ArN discovery x12 | `Agent-Rider-Network/BETTERMENT-DISCOVERY-12-ARN.md` | 8 | landed |
| ArN UI x10 | `Agent-Rider-Network/BETTERMENT-UI-10.md` | 22 | landed |
| Lab docs x10 | `SlidPhiLabs/docs/lab-ledger/BETTERMENT-DOCS-10.md` | 12 | landed |
| Lab x10 | `SlidPhiLabs/docs/lab-ledger/BETTERMENT-LAB-10.md` | 12 | landed |
| Fleet betterment+hardening 2026-12-04 | `SlidPhiLabs/docs/lab-ledger/BETTERMENT-FLEET-HARDENING-2026-12-04.md` | 16 | landed |
| Outreach x20 | `SlidPhiLabs/docs/outreach/BETTERMENT-OUTREACH-20.md` | 22 | landed |
| Site discovery x12 lab half (x6) | `_fix/slidphi-490/docs/lab-ledger/BETTERMENT-DISCOVERY-12.md` | 8 | 490 worktree branch seal |
| Lab 0.9.8 cohesion x10 | `_fix/slidphi-490/docs/lab-ledger/BETTERMENT-LAB-10-098.md` | 22 | 490 worktree branch seal |
| Site x10 | `_fix/slidphi-490/docs/lab-ledger/BETTERMENT-SITE-10.md` | 22 | 490 worktree branch seal |
| Site design 1 | `_fix/slidphi-490/docs/lab-ledger/BETTERMENT-SITE-DESIGN-1.md` | 14 | 490 worktree branch seal |
| slid-llm x37 | `_fix/slidphi-490/packages/slid-llm/BETTERMENT-37.md` | 39 | merged PR #177 |
| CuNi x57 | `AppData/Local/Temp/cuni-x57-wt/BETTERMENT-57.md` | 64 | branch betterment/x57-cuni-whole (code+journal, ship gated) |
| Lab x22 (pointer seal) | `AppData/Local/Temp/spl-lab-x22-wt/BETTERMENT-22.md` | 0 | full seal on branch betterment/x22-lab at docs/lab-ledger/BETTERMENT-LAB-22.md |
| Lab docs x212 | `AppData/Local/Temp/lab-betterment-212/BETTERMENT-212.md` | 213 | 212 doc commits in git bundles under %TEMP%/lab-betterment-212 (unlanded until fetched per repo) |
| AwLPay x22 | `WalletVerse/awlpay/BETTERMENT-22.md` | 24 | landed in WalletVerse |
| Rider PQ Sentinels 0 | `rider-pq-sentinels/BETTERMENT-SENTINELS-0.md` | 0 | shipped note (no numbered passes) |
| Book TXT-8 | `Documents/agentic-security-1000-book/BETTERMENT-TXT-8.md` | 1 | document loop |
| Fellowship papers log | `fellowship-papers/BETTERMENT_LOG.md` | 9 | cycle log, shared definition |
| Lab x44 (2026-12-07) | `SlidPhiLabs/docs/lab-ledger/BETTERMENT-LAB-44.md` | 44 | landed + deployed |
| CuNi x57 per-pass commits | branch `betterment/x57-cuni-whole` in CuNIverse | 51 commits listed | branch (see git log) |
| Lab x22 per-pass commits | branch `betterment/x22-lab` in SlidPhiLabs | 49 commits listed | branch (see git log) |
| slid-llm x34 commits | branch `betterment/x34-slid-llm` in SlidPhiLabs | 27 commits listed | branch (see git log) |
| slid-llm tokens-first branch | branch `betterment/slid-llm-tokens-first` in SlidPhiLabs | 90 commits listed | branch (see git log) |
| ArN keys-x14 branch tip | branch `betterment/keys-x14` in Agent-Rider-Network | 38 commits listed | branch (see git log) |
| ArN harden-layers branch tip | branch `betterment/harden-layers` in Agent-Rider-Network | 37 commits listed | branch (see git log) |
| ArN pq-hybrid-lab branch tip | branch `betterment/pq-hybrid-lab` in Agent-Rider-Network | 37 commits listed | branch (see git log) |
| ArN control-catalog branch tip | branch `betterment/control-catalog` in Agent-Rider-Network | 40 commits listed | branch (see git log) |
| Lab x22 full seal (from branch) | betterment/x22-lab:docs/lab-ledger/BETTERMENT-LAB-22.md | 24 | branch seal |
| python-semver 10x loop branch | python-semver-10x local checkout | 30 commits listed | fork branches (workup 2026-11-30) |
| mem0 loop branch | mem0-loop local checkout | 30 commits listed | fork branches (workup 2026-11-30) |

**Extracted seal pass lines total: 738. Branch commit lines listed: 429.**
Counts are extraction counts, not editorial pass counts: two seals also carry
their xN in the title (the authoritative intended pass count for that loop).

## Seal pass lines (verbatim extraction)


## python-semver + mem0 programme workup (2026-11-30)

Seal: `betterment-loop/WORKUP-2026-11-30.md` - summary doc; per-pass detail in fork branches/PRs

| 1 | python-semver rounds 1-2 (20 passes) | `ceedot-rock/python-semver`, `10x-loop` | 23 | Pushed (reference) |
| 2 | python-semver trimmed submission | same fork, `upstream-perf` | 19 | PR #528 OPEN (no CI checks reported yet) |
| 3 | betterment-loop toolkit | `ceedot-rock/betterment-loop`, `main` | 1 | Public, pushed |
| 4 | mem0 scoped loop (10 passes) | `ceedot-rock/mem0`, `betterment-loop` | 12 | PR #8095 (gate-closed), issue #8096 OPEN (`sdk-python` label auto-applied) |
| 5 | PSI compliance catch-up | `~/psi` interlink | 0 (no edits) | Booted, announced, doctor OK |
1. **Sign the mem0 CLA** via the CLA-assistant link on
2. Optionally comment on
3. Watch [#528](https://github.com/python-semver/python-semver/pull/528)
4. Go.ai follow-up email still blocked on the Porkbun->Cloudflare
5. Decide whether Kiro should be admitted to the PSI ring

## betterment-loop toolkit meta x33

Seal: `betterment-loop/BETTERMENT-33.md` - landed

0. Audit (Pass 0)
## Pass 0 - Audit (complete)
01. [DONE] [P0] `__version__ = "0.2.0"` + `--version`
02. [DONE] [P0] Atomic `save_journal` (tempfile + `Path.replace`)
03. [DONE] [P0] Config validation: required `test_cmd`, typed lists
04. [DONE] [P0] Clear errors on bad/missing JSON config + corrupt journal
05. [DONE] [P1] `timeout_sec` honored in `run()`
06. [DONE] [P1] Missing command -> exit 127 + message
07. [DONE] [P1] Timeout -> exit 124 + `[timeout]` marker
08. [DONE] [P1] `git` missing -> clear `SystemExit`
09. [DONE] [P1] `higher_is_better` + `ratio()` helper
10. [DONE] [P1] Track `bench_exit`; baseline/pass require healthy bench
11. [DONE] [P1] Gate `tail` in journal; print gate FAIL lines on pass
12. [DONE] [P1] `status` command (journal summary + unhealthy labels)
13. [DONE] [P1] `seal` command -> `BETTERMENT-N.md`
14. [DONE] [P1] `pass --allow-dirty`; default dirty-tree WARN
15. [DONE] [P1] `init` seeds `higher_is_better` + `timeout_sec`
16. [DONE] [P1] `init` appends `.betterment/` / `LOOP_REPORT.md` to target `.gitignore`
17. [DONE] [P1] `pyproject.toml` -> 0.2.0, keywords, classifiers, homepage URL
18. [DONE] [P1] `README.md` - commands table, seal/status, higher_is_better, doc surfaces
19. [DONE] [P1] `PLAYBOOK.md` - doc-first-class rule, seal/status, owner gates, updated kickoff
20. [DONE] [P1] `SECURITY.md` - local CLI honesty; no HTTP auth theater
21. [DONE] [P1] `NOTICE` - MIT + lab working-copy attribution
22. [DONE] [P1] `CHANGELOG.md` - 0.2.0 / 0.1.0
23. [DONE] [P1] Package `.gitignore` (caches, `.betterment/`, reports)
24. [DONE] [P2] `templates/bench_template.py` - higher_is_better note
25. [DONE] [P2] `examples/document-surface.md` - doc-loop shape
26. [DONE] [P2] Memory topic `betterment-loop.md` refreshed
27. [DONE] [P2] This seal file + WORKUP pointer note
28. [DONE] [P1] E2E covers `status` + `seal`
29. [DONE] [P1] `higher_is_better` oriented ratios in report
30. [DONE] [P1] Config / corrupt-journal / version unit tests
31. [DONE] [P1] Command-not-found + timeout path tests
32. [DONE] [P1] Atomic journal leftover check + init gitignore seeds
33. [DONE] [P0] `pytest -q` green; seal this file

## betterment-loop toolkit meta x3 (seal x36)

Seal: `betterment-loop/BETTERMENT-36.md` - landed

## Pass 0
## Passes (x3)
1. Add dogfood `.betterment.json` + `scripts/smoke_pricing.py` (bench `pricing_ok`).
2. Seal output includes `Harness: betterment-loop \`{version}\``.
3. Meta tests (`MetaDogfood`) + bump **0.3.1** + CHANGELOG + PLAYBOOK dogfood note.

## ArN x14

Seal: `Agent-Rider-Network/BETTERMENT-14.md` - landed

0. Audit (fresh Pass 0 after x22)
## Pass 0 - Audit (complete)
01. [DONE] [P0] `README.md` - Dual CuNi SKU table (arms 10¢ vs lab `/v1` $0.05); live doors (agentrider.fly.dev, rider-x402.fly.dev); drop "Everything is ArN now" overclaim
02. [DONE] [P0] `arms/README.md` - Dual price section + offline example resolve tip
03. [DONE] [P0] `arn_instance.py` - Document ARN_PROTOCOL as 9-action hire/x402 spine vs 37 full protocol
04. [DONE] [P1] `evidence/control_map.md` + `risk_register.md` - Relative links; `ensure_keypair` -> full receipts.py path
05. [DONE] [P1] `SECURITY.md` - Offline wiring folder; no HTTP auth theater
06. [DONE] [P1] `PERF.md` - Measured build_action + boot ms/call
07. [DONE] [P1] seats 144 qualifier - README/JSON/seats README (plan ~144; live `seat_count` authoritative)
08. [DONE] [P1] `arms/shared.py` `resolve_offline_example()` + `cuni_check.py` refuse empty `--file` body/path
09. [DONE] [P1] `betterment-hq/README.md` + `hq-surface-map.md` - Fence honesty; PSI Meter **$79** (stale $25 called out)
10. [DONE] [P1] `dropins_resolve.py` + `dropins.md` - Expand `~/` via `Path.home()`; runtime does not auto-load registry
11. [DONE] [P1] `NOTICE` - AGPL-or-commercial pointer; peers keep own LICENSE
12. [DONE] [P1] `tests/test_arn_boot.py` - Chamber paths + `chamber_booted` when receipts importable
13. [DONE] [P1] `requirements.txt` - pytest pin; peers: receipts/PyNaCl, warrant-crossmint, rider-x402
14. [DONE] [P1] `.gitignore` + remove tracked empty `chamber/arn-20261128.../trail.jsonl`; `verify_pack.py` sibling receipts walk

## ArN x22

Seal: `Agent-Rider-Network/BETTERMENT-22.md` - landed

0. **Audit / checkup** (complete - protocol, arms, evidence, HQ fence)
## Pass 0 - Audit (complete)
01. [DONE] [P0] `arn_instance.py` - Align ARN_PROTOCOL with cuni_protocol.ALL_ACTIONS (warrant.offer/accept)
02. [DONE] [P0] `arn_instance.py` - Shrink boot docstring to chamber mkdir + protocol list OR wire real offline hooks
03. [DONE] [P0] `cuni_protocol.py` - Reject non-integer floats in _canon_safe/build_action (cents stay int)
04. [DONE] [P0] `dropins.json` - Add referenced registry or stop claiming dropins.json/dropins/ in docs
05. [DONE] [P0] `arms/cuni_*.py` - Portable receipts path: ARN.parent / Path.home() walk (no hardcoded Users path)
06. [DONE] [P0] `arms/*` - Commit fence or .gitignore+README: porcelain must match product surface story
07. [DONE] [P1] `arms/cuni_*.py` - Honor --show-request (require flag or error if neither show nor offline-verify)
08. [DONE] [P1] `arms price` - Single-source price_cents from JSON; py loads it
09. [DONE] [P1] `arms/shared` - Extract shared offline_verify + path bootstrap; drop unused ARMS
10. [DONE] [P1] `tests/test_arms_cli.py` - Offline tests: show-request shape, bad args, missing file; no network
11. [DONE] [P1] `tests/test_cuni_protocol.py` - Assert ARN_PROTOCOL subset SCHEMAS; non-integer float raises
12. [DONE] [P1] `evidence/control_map.json` - Fix drift tokens to full paths (receipts.ensure_keypair, evidence/export_pack.py)
13. [DONE] [P1] `.gitignore` - Ignore .pytest_cache/ and chamber/arn-*/ run dirs
14. [DONE] [P1] `requirements.txt` - Declare py>=3.10, pytest, peer accountable-crew/PyNaCl note
15. [DONE] [P2] `README.md` - Fix dropins bullet; document arms; Windows test commands
16. [DONE] [P2] `cuni_protocol.py` - Optional hex-length guards for sha256 fields
17. [DONE] [P2] `evidence/verify_pack.py` - Distinguish receipts-unavailable vs verify-raised modes
18. [DONE] [P2] `arn_instance.py` - Emit chamber.booted to trail when crew receipts importable offline
19. [DONE] [P2] `betterment-hq/README.md` - Label fence as AgentHQ audit not ArN runtime
20. [DONE] [P2] `betterment-hq/probe-hq-extra.mjs` - Resolve hq.js via HOME/SlidPhiLabs or env
21. [DONE] [P2] `arms emit/ingest` - Refuse empty --file bodies on show-request; document NUL pitfall
22. [DONE] [P2] `verify` - Re-run pytest 14 + verify_cycles + arm smoke; stamp journal DONE

## ArN+site x27

Seal: `Agent-Rider-Network/BETTERMENT-27.md` - landed (490 copies are duplicates)

## Pass 0 scores
## Passes 1-16 (ArN) - DONE
1. Discovery version headers -> `0.9.6-os` (AGENTS.md, agents.txt, ai.txt, humans.txt, llms.txt Protocol surface)
2. PRODUCT.md hero live OS -> `0.9.6-os`
3. agents.txt MCP + `arn_meter_scoreboard` / `arn_meter_avoid`
4. Auth autocomplete split (register `new-password` / login `current-password`)
5. Post-step coach sentence + toast
6. `aria-live` shell toast near titlebar
7. Editor tabs `aria-selected` / `role="tabpanel"`
8. Connect agent card (MCP / OAuth / A2A / AG-UI + copy)
9. Gateway chat transcript + Raw toggle
10. Mobile Explorer titlebar toggle + Esc closes overlays
11. Team members show display name/email + role
12. MandateChain grants mini-panel
13. Empty states with Set up desk / Start session CTAs
14. Skip-to-main link
15. `prefers-reduced-motion`
16. Auth starter-token hint + Pay SKU dual tokens for Team seats
## Passes 17-27 (site) - DONE
17. lab-pass.html -> 89,900 tokens ($899) / parts $1,190
18. persist.html PSI Org 19,900 ($199); Meter year 79,000 ($790)
19. pricing.html PSI Org dual
20. llms.txt strip BOM junk
21. agents.txt psi-meter 79/790 + PERsiST on sale
22. api/agent.js updated 2026-12-02 + suite $0.25/GB + token_note
23. wiki/lab-pass.html -> $899 / $1,190
24. agents.json lab-pass 899 + tokens 89900
25. rider.html + index.html dual-display seats
26. Sweep $495 Lab Pass leftovers across access/box/license/drverified/pricing-data/metadata/llms-full/licensing/COMMERCIAL-LICENSE
27. ai.txt PCC Pro $250/yr dual (fix $790 typo)

## ArN x40

Seal: `Agent-Rider-Network/BETTERMENT-40.md` - landed

0. Pass 0 audit (4 parallel read-only agents: app/, docs, tests/deploy, stranger UX)
## Pass 0 - Audit
01. [DONE] [P0] Snapshot requires `ARN_ADMIN_TOKEN` + redacts passwords/sessions
02. [DONE] [P0] HITL outbox requires `workspace_id` + membership
03. [DONE] [P0] Gateway refunds meter tokens on upstream/local GatewayError
04. [DONE] [P1] Artifact publish rejects sha256/content mismatch
05. [DONE] [P1] HTTP `Server` header uses `app.__version__`
06. [DONE] [P0] Register auto-creates workspace (CTA truth)
07. [DONE] [P0] Bootstrap closed -> human copy (UI)
08. [DONE] [P0] Session actions disabled until `state.sess`
09. [DONE] [P0] `ONE_STOP_SHOP.md` opening verdict current for 0.9
10. [DONE] [P0] `SECURITY.md` retargeted to product OS front door
11. [DONE] [P0] `llms.txt` protocol surface -> 0.9 gateway/HITL/ops/durable
12. [DONE] [P0] `fly.toml` - do not claim STORE_MIRROR without volume
13. [DONE] [P0] `docs/ONE_STOP_SHOP_RESEARCH.md` supersession banner
14. [DONE] [P1] `README.md` Live doors + what 0.9 ships
15. [DONE] [P1] `agents.txt` quickstart + MCP tools
16. [DONE] [P1] ONE_STOP_SHOP control-plane rows gateway/HITL
17. [DONE] [P1] ONE_STOP_SHOP inventory baseline -> 0.9
18. [DONE] [P1] `ai.txt` capability one-liner
19. [DONE] [P1] `NOTICE` product-OS framing 0.9.0-os
20. [DONE] [P2] `PRODUCT.md` numbered surface list
21. [DONE] [P2] `PERF.md` OS bench metric names
22. [DONE] [P1] `.dockerignore` allow `docs/**` + SECURITY.md
23. [DONE] [P1] Dockerfile default `ARN_ENTRY=os`
24. [DONE] [P1] HITL quorum honesty (`quorum_enforced: false`)
25. [DONE] [P1] UI `escapeHtml` for innerHTML surfaces
26. [DONE] [P1] OIDC local mock HTML-escapes `state`
27. [DONE] [P1] Durable load prefers newer of JSON vs SQLite
28. [DONE] [P2] Gateway usage prompt vs completion token split
29. [DONE] [P1] Health/durable honesty (mirror gated until volume)
30. [DONE] [P1] UI auto `ensure_ops` after register+workspace
31. [DONE] [P1] Humanize auth/ops error strings
32. [DONE] [P1] Register as primary stranger CTA
33. [DONE] [P1] Session list selects `state.sess`
34. [DONE] [P1] Password min-8 hint + display_name from email
35. [DONE] [P1] InsufficientTokens -> Pay nudge
36. [DONE] [P2] Auth form submit on Enter
37. [DONE] [P1] Tests: snapshot redact, outbox, sha mismatch, upstream refund
38. [DONE] [P1] Tests: `ARN_MODEL_ALLOW` + `messages_required`
39. [DONE] [P1] Tests: sqlite primary + `ARN_DATA_DIR` recovery
40. [DONE] [P1] `dropins.json` first_party_os note for gateway/hitl/ops/durable

## ArN discovery x12

Seal: `Agent-Rider-Network/BETTERMENT-DISCOVERY-12-ARN.md` - landed

## Pass 0 - Audit score
## Passes 1-6
1. **README.md** - Live version -> `0.9.8-os`; OS paths add engines + humans.txt + meter peg; "What 0.9.8-os ships" lists Warrant/Tollkeeper/PERsiST/AgentHQ/Interlink/BYO; ENGINES.md operator link.
2. **llms.txt** - Protocol + SKU tables completed with separators; pack rows dual-display tokens + catalog $; dated 2026-12-02; Lab GEO hub retained; protocol rows for four engines unchanged/complete.
3. **agents.txt** - Version `0.9.8-os`; engine doors section; quickstart steps 13-19 for ready/interlink/warrant/toll/memory/hq; buy path dual (Stripe + x402); MCP tools list matches `app/protocols/mcp.py` (not stale); cite lab GEO hub.
4. **ai.txt / humans.txt** - Version `0.9.8-os`; one-liner names four engines; buy path dual tokens (Stripe/x402 + pack $ from SoT); humans cites GEO hub + ENGINES.md.
5. **AGENTS.md / PRODUCT.md** - PRODUCT hero -> `0.9.8-os`; product surface items 14-17 for four engines; cross-links among PRODUCT/README/AGENTS/agents/llms/humans/ENGINES; AGENTS discovery index + GEO hub cite. Historical 0.9.0-0.9.7 changelog lines in PRODUCT left as history (not "current").
6. **robots.txt** - Version stamp; discovery index comment pointing at llms/AGENTS/agents/ai/humans/healthz; Allow `/robots.txt`; Sitemap remains `https://spl-arn.fly.dev/llms.txt` (no separate sitemap.xml - GEO prefers llms).

## ArN UI x10

Seal: `Agent-Rider-Network/BETTERMENT-UI-10.md` - landed

## Pass 0 - audit
1. Inspector clutter - no section strip; engines buried under Tokens/Thrift/Billing.
2. New engine cards weaker than Interlink/Thrift (no shared chrome, uneven stats).
3. Warrant inputs unlabeled (placeholders only) - a11y gap.
4. Memory / HQ textareas unlabeled.
5. Ghost-only CTAs - Issue / Remember / Ensure not primary.
6. Empty states mute-only (no coach-style guidance).
7. No activity-bar entry for engines - not first-class in nav.
8. Mobile inspector = endless card dump; tabs not sticky.
9. No coach copy when switching to / acting on engines.
10. No success micro-interaction on boards after Issue/Remember/Post.
## Passes 1-10 - DONE
| 1 | Inspector **Meter | Engines | Desk** tab strip (`role="tablist"`) - collapses clutter |
| 2 | **Engine card chrome** - teal left rule, status dot on `h3`, Engines lead banner |
| 3 | **Primary CTAs** - Issue, Remember, Ensure room |
| 4 | **Warrant labeled form** - Agent / Max ¢ fields |
| 5 | **Memory + HQ labels** - Observation / Coord message |
| 6 | **Sticky inspector tabs** + inspector width 312px (mobile-friendly strip) |
| 7 | **Empty states** - Warrant / Memory / HQ coach-style copy; Tollkeeper Allowlisted count |
| 8 | **`board-flash`** micro-interaction on engine boards after refresh/actions |
| 9 | **Coach copy** on Engines/Desk/Meter tab switch + Issue/Remember/Ensure/Post |
| 10 | **Activity bar Engines** button -> opens inspector on Engines tab |

## Lab docs x10

Seal: `SlidPhiLabs/docs/lab-ledger/BETTERMENT-DOCS-10.md` - landed

0. Audit lineup READMEs/docs (PSI pack, Rider, ARN, SlidPhiLabs, CuNi, AgentHQ, TruGame, Grok WIP)
## Pass 0 - Audit (complete)
01. [DONE] [P0] `psi/SOCIALS-FINDINGS.md` - Recreate missing SOCIALS pack (or strip dead pointers in SELL-KIT/product-priority)
02. [DONE] [P0] `psi/README.md` - License section: Embed $990, Lab Pass $899, PERsiST $0.25+$1/1M; keep inference framing
03. [DONE] [P0] `psi/SELL-KIT.md` - Full ladder + PERsiST; inference titles; refresh meter headlines separately; fix Gumroad
04. [DONE] [P0] `psi/HN-SHOWHN.md` - Fix URL/visibility honesty; full ladder; dated meter cache vs cost separate
05. [DONE] [P1] `psi/DEMO.md` - Add product framing header (inference tool, tokens/task, commercial seats)
06. [DONE] [P1] `psi/identity.md` - Note Windows host path vs /home/ceedotrock successor-template
07. [DONE] [P1] `SlidPhiLabs/README.md` - PSI-first table row; Lab Pass $899; date stamp; mention AgentHQ
08. [DONE] [P1] `docs/site/pricing.json rule + persist.html` - Sync rule string + persist page: PERsiST on sale + inference; kill $25/$495 leftovers
09. [DONE] [P1] `trugame-demo-30s/README.md` - Honesty: demo_30s.py/mp4 missing on main; point PR #135; product-or-archive undecided
10. [DONE] [P1] `docs/rescue or LAB-STATUS` - Add short Grok WIP restore runbook stub (PR #134) OR fix hq.html Meter $25 + products.html AgentHQ card

## Lab x10

Seal: `SlidPhiLabs/docs/lab-ledger/BETTERMENT-LAB-10.md` - landed

0. Pass 0 audits (site / board-packages / products-agents) -> temp journals
## Pass 0 - Audit (complete)
01. [DONE] [P0] Heal `docs/site/pricing.json` internals (`math.lab_pass_year` 899, `parts_sum` 1190, `suite.usd_per_gb_after_free` 0.25, rule string)
02. [DONE] [P0] Sync agent surfaces: `llms.txt` (prices + mojibake) | `agents.txt` | `ai.txt` | `agents.json` | `api/agent.js`
03. [DONE] [P0] Sync human money pages: `pricing.html`, `products.html`, `lab-pass.html`, `persist.html`, `access*`, wiki lab-pass/psi, license/humans/metadata
04. [DONE] [P0] Checkout honesty: `assets/buy.js` FALLBACK cents | `payments-rails.js` lab-pass blurb + suite `rate_cents` 25 | `suite-pricing.js`
05. [DONE] [P0] `packages/spl-pay-per-suite`: remove duplicate `free_window`; raise unpaid meter **5¢->25¢** (bulk 20¢, min $0.25) to match Door 1; tests 16/16
06. [DONE] [P0] `lab-board/dashboard/SECURITY.md` - open local lab seat honesty (no fake Bearer)
07. [DONE] [P0] `psi/interlink/STATE.md` - Workspace email policy; restore product-book dollar line
08. [DONE] [P0] `docs/agent-skills/agent-rider/SKILL.md` - Lab Pass **$899/yr**
09. [DONE] [P1] Package hygiene: add `version: 0.1.0` to six lab-board packages; `@slidphi/sdk` `exports`; `phi-rest` `main`
10. [DONE] [P1] `STATUS.md` stamp 2026-12-01 - PSI-first kickoff; inbox Workspace; pointer to this journal; suite-pricing + catalog tests green

## Fleet betterment+hardening 2026-12-04

Seal: `SlidPhiLabs/docs/lab-ledger/BETTERMENT-FLEET-HARDENING-2026-12-04.md` - landed

## Pass 0 - fleet audit (combined lenses)
## Passes executed (betterment)
1. Probe full fleet (13 apps + ollama).
2. Write local `.cloudflared/config.yml` ingress for `ollama.slidphilabs.com` -> `127.0.0.1:11434` + `httpHostHeader`.
3. Start `cloudflared tunnel run arn-slid-llm` (logfile `%TEMP%\arn-slid-llm-tunnel.log`).
4. Confirm local Ollama has `slid-llm:latest`.
5. Start awlpay + gitdepot machines (auto-started under probe load).
6. CuNi: alias `/health` in `playground/server.py`; deploy `spl-cuni-studio` (**live `/health` 200**).
7. Rider worktree: add `src/app/health/route.ts`; set `fly.toml` app `spl-agentrider`; deploy (**`spl-agentrider.fly.dev/health` 200**).
8. Re-probe; discover dual-hostname + empty secrets (hardening).
## Passes executed (hardening)
1. **Locate** Fly app that serves `agentrider.fly.dev` (ewr) or migrate brand DNS/cert onto `spl-agentrider` after secrets import.
2. **Import** `RIDER_PRIVATE_KEY` / `RIDER_PUBLIC_KEY` (+ Stripe/Supabase) into `spl-agentrider` without printing values.
3. Deploy `/health` to the **brand** app (or cutover hostname).
4. Persist cloudflared (Task Scheduler / AWS wake) per `arn-slid-llm-tunnel.md`.
5. Orphan product-or-archive for full-fleet 444.

## Outreach x20

Seal: `SlidPhiLabs/docs/outreach/BETTERMENT-OUTREACH-20.md` - landed

## Pass 0 - audit
## Passes 1-20
1. Master `README.md` -> full pack index + draft-only + ArN->PSI frame.
2. Add `STATUS.md` rollup with sent counts.
3. Rewrite `partnership-dm.md` ArN-first + Meter **7,900 tokens ($79)**.
4. `solo-builders-100.md` header lead-order + 0/100 sent note.
5. Rewrite `arn-cuni-pin-drafts-2026-12-06.md` tokens-first + `/claim`.
6. Expand `ai-vc-funds-README.md` with blast rollup + thrift hygiene.
7. Clean `ai-vc-send-log-2026-12-03.md` encoding + future-follow-up rules.
8. Clean `sbl-outreach-README.md` encoding + claim CTA hygiene.
9. Clean `sbl-guild-pitch.md` encoding.
10. Clean `sbl-outreach-dm.md` encoding + optional `/claim` + ArN lead.
11. Go.ai supersession banner (historical send; do not resend).
12. LinkedIn InMail SoT -> tokens-first + ArN desk for **new** copy.
13. Associates guardrails: relative path + future thrift/tokens note.
14. Super Protocol status: inbox re-check (stale 2-day window).
15. Add `.gitignore` for `.tavily/`.
16. Partnership follow-up: pilot tokens + free-seat language aligned.
17. SBL DM follow-up: ArN pilot CTA.
18. Claims hygiene block centralized in master README.
19. Cross-link packs (SBL <-> solo-100; AI VC <-> send-log).
20. Seal this journal.

## Site discovery x12 lab half (x6)

Seal: `_fix/slidphi-490/docs/lab-ledger/BETTERMENT-DISCOVERY-12.md` - 490 worktree branch seal

## Pass 0 - audit scores
## Passes 1-6 (one concrete honesty/alignment fix each)
| 1 | NEO | Strip UTF-8 BOM from `docs/site/llms.txt` |
| 2 | GEO | Heal `agents.json`: suite `window`/`free_window`=`lifetime-per-address`, `min_paid_usd`=0.25; sku_cheat_sheet SoT (psi-org 199, embed 990, pcc-pro 25/250, lab-pass 899); add `token_packs`; version 2.6.1 |
| 3 | DEO | Rewrite `.well-known/agents.txt` (Lab Pass $899, lead PSI, ArN 0.9.8, token packs); sync `.well-known/agents.json` <- `agents.json` |
| 4 | Human / GEO | Root `README.md`: PSI->Rider lead, ArN OS, Lab Pass **$899**, discovery URLs, prices as-of **2026-12-02** |
| 5 | DEO | `api/agent.js` v1.28.0: `updated` 2026-12-02, `agent_os` + 0.9.8 note, ArN/Tollkeeper roster, storefront ArN, per-address free tier, `@slidphi` npx |
| 6 | GEO + NEO/SEO | Token packs in `llms.txt` / `agents.txt` / `ai.txt` / `humans.txt` / `DISCOVERY.md`; `platform.json` agent_platform ArN engines; replace stub `docs/site/README.md`; sitemap lastmods 2026-12-02 + discovery locs; align llms x402 door to `/api/x402-products` |

## Lab 0.9.8 cohesion x10

Seal: `_fix/slidphi-490/docs/lab-ledger/BETTERMENT-LAB-10-098.md` - 490 worktree branch seal

## Pass 0 - Audit
01. Heal `pricing.json` SoT (math, suite, lab_pass, psi_spend, persist, rule)
02. Raise suite meter to 25¢ in site `suite-pricing.js` + `@slidphi/spl-pay-per-suite`
03. `buy.js` FALLBACK cents
04. `payments-rails.js` SKU cents + suite meter
05. `api/agent.js` catalog + one_liner + suite_pricing
06. `agents.txt` / `llms-full.txt` PERsiST + SKU cheat sheet
07. ArN `0.9.7-os` / `0.9.8-os` engines in DISCOVERY / agents.json / llms.txt / ai.txt
08. Lab Pass $899 across human money + license surfaces
09. Align price-sweep / suite-pricing tests + `pricing-data.mjs` mirror
10. Seal this journal
## Passes 1-10
| 1 | `b5a29fb5` | `docs/site/pricing.json` - PSI 79/790, Org 199, Embed 990, Lab Pass 899/parts 1190, suite 0.25, PERsiST rates set |
| 2 | `19eae9e0` | `docs/site/api/suite-pricing.js` + `packages/spl-pay-per-suite` (quote/README/package.json/mcp-server/tests) - 25¢, drop duplicate `free_window` |
| 3 | `3aa6431d` | `docs/site/assets/buy.js` FALLBACK: psi-meter 7900 | psi-org 19900 | psi-meter-year 79000 | lab-pass 89900 |
| 4 | `e8c2badf` | `docs/site/api/lib/payments-rails.js` matching cents + suite rate_cents 25 |
| 5 | `b9f8e6e6` | `docs/site/api/agent.js` STANDING + one_liner + suite_pricing; notes ArN 0.9.7-os |
| 6 | `0aa1e8b5` | `docs/site/agents.txt` + `llms-full.txt` - PERsiST on sale; psi-meter 79/790 |
| 7 | `7602af66` | `DISCOVERY.md` | `agents.json` | `llms.txt` | `ai.txt` - 0.9.7 live / 0.9.8 engines (Warrant, Tollkeeper, PERsiST memory, AgentHQ coord; HQ Stripe on lab `/hq`) |
| 8 | `def3b0e8` | Lab Pass $899 + PERsiST honesty on lab-pass/access/license/pay/wiki/SKILL/licensing/metadata/welcome/mcp-catalogs/persist/products/... |
| 9 | `16eb9ff4` | `price-sweep.test.mjs` | `suite-pricing.test.mjs` | `check-prices.mjs` | `assets/pricing-data.mjs` |
| 10 | branch tip | Seal journal (this file; `git log -1 --oneline`) |

## Site x10

Seal: `_fix/slidphi-490/docs/lab-ledger/BETTERMENT-SITE-10.md` - 490 worktree branch seal

## Pass 0 - audit scores (source walk)
1. llms.txt - ArN 0.9.8 engines discovery (Warrant / Tollkeeper / Memory / AgentHQ)
2. hq.html - free in-OS HQ room vs paid `/hq` honesty + Open ArN CTA
3. persist.html - memory engine under ArN + Open ArN CTA (shop stays)
4. products.html - once-per-address + pulsar $490 + chrome.js
5. products.html - AgentHQ card + engines strip + Warrant/Tollkeeper engine labels
6. index.html - Warrant slide engine framing + engines line in prices
7. pricing.html - engines-under-ArN note + Warrant/HQ engine copy
8. rider.html - compact CTAs (mobile) + engines sentence
9. chrome.js - ArN OS first; PERsiST->PSI; Tollkeeper in Agents footer; `?v=55`
10. index.html - carousel slide 9 TEACHAiD -> AgentHQ
## Passes applied
1. **llms.txt:** step 6c + Discovery AgentHQ dual surface; Warrant/Tollkeeper as ArN engines; no invented prices.
2. **hq.html:** kicker "ArN engine"; free in-OS room vs $29.99 hosted; Open ArN CTA.
3. **persist.html:** engines-under-ArN memory note; Open ArN CTA; Meter shop unchanged.
4. **products.html:** PCC "once per address"; Pro year $250; pulsar closed embed $490 + link; chrome.js?v=55.
5. **products.html:** engines strip; AgentHQ card; Warrant/Tollkeeper | ArN engine kickers.
6. **index.html:** Warrant slide engine + ArN CTA; prices strip engines line.
7. **pricing.html:** engines note under token packs; Warrant/AgentHQ summaries mention ArN.
8. **rider.html:** engines note; CTA row cut to 5 primary + "More" links (mobile).
9. **chrome.js:** MORE order ArN OS -> AgentHQ -> Rider -> Warrant -> Tollkeeper -> PSI; footer Agents adds Tollkeeper, PSI label; cache `?v=55` on touched pages.
10. **index.html:** slide 9 AgentHQ (paid vs free room); tabs updated.

## Site design 1

Seal: `_fix/slidphi-490/docs/lab-ledger/BETTERMENT-SITE-DESIGN-1.md` - 490 worktree branch seal

## Pass 0 - weak links (live)
1. **Deploy gap:** Branch had token meter; production HTML pinned `chrome.js?v=50` -> zero visible change.
2. **Hero CTAs buried the desk:** Primary button was "Buy PSI Meter"; ArN OS was slide #2 only.
3. **No token unit in the header/hero:** Lab meter peg (1 token = $0.01) invisible at first glance.
4. **Mission CTA drift:** "Claim AgentHQ - $29.99/mo" competed with the desk story.
5. **Prices strip:** Rider seats first; token packs and ArN Team missing from the strip.
6. **Encoding junk:** PowerShell writes left `` / `` mojibake in kickers and arrows.
## Passes applied
1. Hero rewrite -> "One desk..." + gold **Buy 10k tokens ($79)** + **Open ArN OS** as primary.
2. Token pill under kicker: `Lab meter | 1 token = $0.01`.
3. Chrome header: high-contrast ink/gold **Lab tokens** chip + teal **Buy tokens** (v=54 cache bust).
4. Mission CTAs -> Open ArN + Buy tokens (+ signup/products).
5. Prices strip leads with token packs + ArN Team + PSI.
6. Mojibake cleanup on home; all HTML chrome pins -> `?v=54`.

## slid-llm x37

Seal: `_fix/slidphi-490/packages/slid-llm/BETTERMENT-37.md` - merged PR #177

## Pass 0 - audit
## Passes 1-37
1. Bump package story to **0.2.1** in `__init__.py`.
2. Expand **SYSTEM_PROMPT**: ArN door, PSI engine, Org/Embed/Lab Pass, thrift separate headlines.
3. Sync **Modelfile** SYSTEM to the same prompt text.
4. Fix corpus lead-product QA (drop "PERsiST not on sale").
5. Fix corpus Meter QA -> **$79/$790** + Org/Embed/Lab Pass.
6. Fix corpus PERsiST quote -> **on sale** $0.25 / $1/1M (no invent seat).
7. Add Lab Pass **$899** QA.
8. Add ArN vs PSI engine QA.
9. Add thrift / cache honesty QA (corpus pin cite-only).
10. Add pilot **SPL-ArN-pilot2026** QA.
11. Add refuse invent-cache QA.
12. Keep refuse invent-x402 QA.
13. Filter discovery chunks with stale PERsiST/Meter strings.
14. Add `priced_lab_qas()` helper for tests.
15. Wire `corpus.main` CLI print row count.
16. Host: expand `_UNSAFE` invent-cache/thrift needles.
17. Host: `SLID_LLM_HEADERS` / `ARN_SLID_LLM_HEADERS` support.
18. Host: `health()` probe.
19. Host: optional `max_tokens` / `num_predict`.
20. Host CLI `--health` / `--max-tokens`.
21. Tests: locked-book needles in priced QAs.
22. Tests: built corpus rejects stale Meter/PERsiST.
23. Tests: version + SYSTEM_PROMPT ArN/cache lines.
24. Tests: refuse invent cache / fake 95%.
25. Tests: health-down honest.
26. Tests: Modelfile tracks SYSTEM_PROMPT prices.
27. README: remove off-sale claim; SoT table; ArN/env.
28. README: link ArN AWS wake doc + PUBLIC-HARNESS.
29. Add **SECURITY.md**.
30. Add **PERF.md**.
31. Add **scripts/smoke_prices.py**.
32. Add **data/.gitkeep**.
33. Add **.betterment.json** (pytest + smoke gates).
34. CHANGELOG **0.2.1** entry.
35. pyproject version **0.2.1**.
36. train_qlora docstring: rebuild corpus after price edits.
37. Seal this journal; verify pytest + smoke.

## CuNi x57

Seal: `AppData/Local/Temp/cuni-x57-wt/BETTERMENT-57.md` - branch betterment/x57-cuni-whole (code+journal, ship gated)

1. **Binary** - CLI help/exits, release/binstall/Homebrew, version SoT
2. **Code** - exactness runners, Windows proof hygiene, catalog honesty, lab-board cuni/cuni-parse, unity-pqc-cuni
3. **Whole** - Studio/playground discovery, arms, SKUs, site product docs, SECURITY/PERF
## Pass 0 summary
## Pass log
| 0 | all | Audit sealed in this file + subagent backlogs |
| 1 | whole/binary | `033af76` - `/health`+`/api/health`; health `cuni_version`; index/protocol install **v0.10.0**; bank usage exit **2**; `print_usage` newline before emit; SECURITY **0.10.x**; **PERF.md**; GETTING_STARTED money seats + `--all`; doc pins; LICENSE-FAQ **$490**; TOP50 catalog **53**; binstall `{ binary-ext }`; `.gitattributes` LF |
| 2 | whole | `b7aa283` - repair mojibake/BOM; ABOUT crates **0.10.0** + hosted check **$0.05**; SECURITY `< 0.10.0`; TOP50 archive note (53 not 144) |
| 3 | whole | `2ec3e02` - protocol.json native seats sync (rb/lua/sol) + PROTOCOL install honesty **v0.10.0**; playground discovery **0.10.x** |
| 4 | whole | `f397450` - STUDIO_COST always-on honesty; README money seats + Windows install; CHANGELOG **0.10.0** compare links |
| 5 | code | exactness `CUNI_BIN`: env -> target/{release,debug}/cuni(.exe) -> PATH; py runner python3->python->sys.executable |
| 6 | code | `test_exactness.py`: skip e2e when binary missing; synthetic tests still run; TEMP not /tmp |
| 7 | code | `tests/common/mod.rs` `home_dir` (HOME\|USERPROFILE) + `join_path_env`; all HOME-reading `proof_*.rs` switched |
| 8 | code | `proof_mlparity`: runtime home + Windows-safe PATH; `proof_firmware`: `#![cfg(unix)]` for PermissionsExt/chmod/bash |
| 9 | code | Delete dead `check::check_file` wrapper (callers use `check_file_only`) |
| 10 | whole | exactness README honest default seats + discovery/install; ARMS Tap = `brew tap ... && brew install cuni` / `cargo install cuni` |
| 11 | code | `c-driver/tests/run_tests.sh` workdir via TMPDIR/TEMP (fallback /tmp) |
| 12 | binary | Unify `Formula/cuni.rb` = `homebrew/Formula/cuni.rb` = `packaging/homebrew/cuni.rb` (SoT = homebrew/) |
| 13 | binary | `homebrew/README.md` prebuilt tarball honesty (not source/`cargo` build) |
| 14 | binary | README brew/binstall/clone prefer **Slid-Phi-Labs/CuNIverse**; Windows workflow-vs-shipped asset honesty |
| 15 | binary | CHANGELOG Unreleased: Windows release matrix honesty (workflow five targets vs v0.10.0 shipped four) |
| 16 | binary | `docs/PACKAGING.md`: dedupe aarch64-apple-darwin; Windows row; Homebrew SoT path |
| 17 | binary | `packaging/scripts/build-release-assets.sh`: host-only helper; GHA release.yml is matrix SoT |
| 18 | binary | `.github/workflows/publish-crates.yml`: gate on Slid-Phi-Labs/CuNIverse **or** ceedot-rock/cuni |
| 19 | binary | `src/main.rs`: emit write I/O failures -> exit **1** (not usage 2) |
| 20 | binary | Route `cuni bank --help` (and sibling subcommands) after dispatch; bank help exit **2** |
| 21 | whole | FINANCIAL + README hosted check **$0.05** (Studio/site SoT; Lab dual-door note) |
| 22 | whole | `playground/Dockerfile` `ARG CUNI_PUBLIC_TAG=0.10.0` injected into env |
| 23 | whole | Root `llms.txt`: Transparency -> in-tree arm; ARMS/docs -> CuNIverse |
| 24 | whole | `HANDOFF.md`: bank wired; 0.10.0 / CuNIverse pins |
| 25 | whole | `CONTRIBUTING.md`: clone CuNIverse + v0.10.0 pin |
| 26 | whole | `skills/cuni/SKILL.md`: install **0.10.0** + money-seat note |
| 27 | code | `src/check.rs`: lowering vs onchain honesty comment |
| 28 | code | `playground/agent_lib.py`: python3->python->sys.executable fallback |
| 29 | whole | `COMMERCIAL.md` SKU **$490** sync with LICENSE-FAQ |
| 30 | whole | `docs/BANK.md` + `docs/FINANCIAL.md` install tag pins **v0.10.0** |
| 31 | whole | `docs/ONCHAIN.md` install tag pin **v0.10.0** |
| 32 | whole | `AGENTS.md` UTF-8 repair + CuNIverse product facts |
| 33 | whole | M1 milestone archive note (live **53**, not 144) |
| 34 | whole | M2 milestone archive note (live **53**, not 144) |
| 35 | whole | `REMOVED_FAT.md` archive banner (live catalog 53) |
| 36 | whole | `playground/llms.txt` CuNIverse + install tag |
| 37 | whole | `playground/agents.txt` PassDocs CuNIverse + tag/catalog |
| 38 | whole | `package.json` repository CuNIverse (version/license already 0.10.0 AGPL) |
| 39 | whole | `examples/agent/README.md` 0.10.0 + Windows python note |
| 40 | whole | `PERF.md` App Control **4551** notice |
| 41 | whole | `Cargo.toml` repository/documentation CuNIverse |
| 42 | whole | `CITATION.cff` repository CuNIverse (version stays 0.10.0) |
| 43 | whole | `examples/onchain/README.md` pin **0.10.0** (was 0.8.0) |
| 44 | code | `exactness/.../skill.py` money-seat vs `DEFAULT_SEATS` note |
| 45 | whole | `playground/robots.txt` CuNIverse + v0.10.0/catalog |
| 46 | whole | `playground/agents.json` github CuNIverse |
| 47 | whole | `ARMS.md` Tap prebuilt + CuNIverse pin |
| 48 | whole | `PROTOCOL.md` source/GitHub CuNIverse |
| 49 | whole | `protocol.json` GitHub links CuNIverse |
| 50 | whole | playground `PROTOCOL.md` + remaining `llms.txt` CuNIverse links |
| 51 | whole | `homebrew/CONTRIBUTING.md` tag example **v0.10.0** |
| 52 | whole | `homebrew/SECURITY.md` upstream CuNIverse |
| 53 | whole | `transparency/README.md` in-tree arm + CuNIverse |
| 54 | whole | `anchoring/README.md` v0.10.0 / transparency companion |
| 55 | binary | CHANGELOG **0.10.0** release matrix five-target honesty |
| 56 | whole | `docs/GETTING_STARTED.md` clone CuNIverse |
| 57 | whole | `UNIVERSE.md` Tap prebuilt honesty |
- **Pass count:** 57 numbered fixes after Pass 0 audit (table rows 1-57).

## Lab x22 (pointer seal)

Seal: `AppData/Local/Temp/spl-lab-x22-wt/BETTERMENT-22.md` - full seal on branch betterment/x22-lab at docs/lab-ledger/BETTERMENT-LAB-22.md

(no numbered pass lines extracted; headings:)

## Lab docs x212

Seal: `AppData/Local/Temp/lab-betterment-212/BETTERMENT-212.md` - 212 doc commits in git bundles under %TEMP%/lab-betterment-212 (unlanded until fetched per repo)

## Pass journal
| 1 | accountable-crew | `README.md` | Add navigation to `agent-loop/providers.py`, `agent-loop/agent_loop.py`, `mandate-gate/gate.py` | `04481ab0a935` |
| 2 | agent-rider | `src/README.md` | Repair `docs/PAYMENT_PATHS.md`, `docs/AMP_MILESTONE.md`, `docs/HOST_ATTESTATION.md`, `docs/OPERATOR_JOIN.md`, `docs/PAYMENT_PATHS.md`, `docs/SETTLE_SMOKE.md`, `docs/AMP_MILESTONE.md`, `docs/AMP_INTEGRATION_SKETCH.md`, `docs/AMP_RIDER_MAP.md`, `docs/HOST_ATTESTATION.md`, `docs/QUICKSTART.md`, `docs/SETTLE_SMOKE.md`, `docs/QUICKSTART.md`, `docs/CAPTURE-60s.md`, `docs/CASE-STUDY-rider-pcc.md`, `docs/MCP-x402-listing.md`, `docs/CUNI_CITIZEN_GATE.md` | `1593fdbb9675` |
| 3 | agent-rider-network | `arms/README.md` | Add navigation to `arms/cuni_check.py`, `arms/cuni-check.json`, `arms/cuni_seats.py` | `b2cd16d41e92` |
| 4 | agentbiblecodec | `README.md` | Add navigation to `bible.md`, `tools/check_ports.py`, `bible-index.json` | `3e51b37afb39` |
| 5 | betterment-loop | `README.md` | Add navigation to `betterment_loop.py`, `templates/bench_template.py` | `77fb472cb44a` |
| 6 | blokverse | `docs/DEVNET-DEPLOY.md` | Add navigation to `blokz/Anchor.toml`, `blokz/src/lib/game/vault.ts`, `blokz/src/lib/game/idl/blokz_stake.json` | `0edecc413292` |
| 7 | conductor | `README.md` | Add navigation to `src/store.ts`, `src/cuni.ts`, `scripts/cuni-local.mjs` | `afa191857c10` |
| 8 | cuniverse | `README.md` | Add navigation to `docs/SOLANA.md`, `docs/DECIMAL.md`, `docs/TIME.md` | `2edc8b4a4a0f` |
| 9 | gitdepot-hub | `docs/business/risk-register.md` | Add navigation to `docs/business/roadmap-template.md` | `5e68bc7fc5bb` |
| 10 | great-agentic-olympiad | `harness/README.md` | Add navigation to `harness/manifest.json`, `harness/lib/depot.mjs`, `data/olympiad.json` | `2b3cf6be086a` |
| 11 | honoranchor | `README.md` | Add navigation to `src/mandate-gate.ts`, `src/receipts.ts`, `src/tools.ts` | `afef54a4f71f` |
| 12 | l33tverse | `chaseflow-invoices/README.md` | Add navigation to `chaseflow-invoices/blueprint/backend/02_BILLING.md` | `e32044630239` |
| 13 | lab-ops | `README.md` | Add navigation to `LAO-OPERATIONS-STANDARD.md` | `fe0d4ebe3b4f` |
| 14 | memoryverse | `json-chamber-sdk/BLACKBOX-POLICY.md` | Add navigation to `json-chamber-sdk/server/checkout_server.py` | `5fec932e46e1` |
| 15 | nebius-nvidia-entry | `README.md` | Add navigation to `research/nebius-token-factory.md` | `4da9a39ce13e` |
| 16 | no-key-docker | `README.md` | Add navigation to `demo.py`, `swarm.py`, `warrant_lib.py` | `58e43d594551` |
| 17 | pccverse | `README.md` | Add navigation to `package.json` | `1e1ca47c14de` |
| 18 | proofline | `README.md` | Add navigation to `tools/gen_images.py` | `f89813bc34dc` |
| 19 | psi | `README.md` | Add navigation to `identity.md`, `goals.md`, `env-model.json` | `3eb33c53233d` |
| 20 | qr-compressor | `CONTRIBUTING.md` | Add navigation to `src/crunch.ts`, `src/ink.test.ts` | `7b004dd7048b` |
| 21 | quantum-chem-refit | `README.md` | Add navigation to `competition/verifiers/LICENSE.txt`, `C30_PRICING_CHECK.md` | `0a9ad05ecc2c` |
| 22 | rider-x402 | `CONTRIBUTING.md` | Add navigation to `server.py` | `47a41c81917f` |
| 23 | riderverse | `Agent-Rider/src/README.md` | Repair `Agent-Rider/docs/PAYMENT_PATHS.md`, `Agent-Rider/docs/AMP_MILESTONE.md`, `Agent-Rider/docs/HOST_ATTESTATION.md`, `Agent-Rider/docs/OPERATOR_JOIN.md`, `Agent-Rider/docs/PAYMENT_PATHS.md`, `Agent-Rider/docs/SETTLE_SMOKE.md`, `Agent-Rider/docs/AMP_MILESTONE.md`, `Agent-Rider/docs/AMP_INTEGRATION_SKETCH.md`, `Agent-Rider/docs/AMP_RIDER_MAP.md`, `Agent-Rider/docs/HOST_ATTESTATION.md`, `Agent-Rider/docs/QUICKSTART.md`, `Agent-Rider/docs/SETTLE_SMOKE.md`, `Agent-Rider/docs/QUICKSTART.md`, `Agent-Rider/docs/CAPTURE-60s.md`, `Agent-Rider/docs/CASE-STUDY-rider-pcc.md`, `Agent-Rider/docs/MCP-x402-listing.md`, `Agent-Rider/docs/CUNI_CITIZEN_GATE.md` | `9492711fa926` |
| 24 | rozgar | `README.md` | Add navigation to `fly.toml` | `96713c4db4cc` |
| 25 | slidphi-mcp-services | `CONTRIBUTING.md` | Add navigation to `package.json`, `server.js`, `README.md` | `b209156a58b4` |
| 26 | slidphiagent | `README.md` | Add navigation to `COMMS.md` | `70fd3e95ac6d` |
| 27 | slidphilabs | `docs/lab-ledger/README.md` | Add navigation to `docs/site/licensing.json`, `docs/NPM_PRICING.md` | `6e8a4c7f822c` |
| 28 | teachaid | `README.md` | Add navigation to `lib/grade.js`, `server.js`, `api/chat.js` | `2a948a81a56a` |
| 29 | walletverse | `awlpay/README.md` | Add navigation to `awlpay/server/paypal.py`, `awlpay/openapi.yaml`, `awlpay/fly.toml` | `b52bf1b3c2f1` |
| 30 | warrant-crossmint | `README.md` | Add navigation to `warrant.py`, `crossmint_stub.py`, `integration.py` | `cd1ff0003723` |
| 31 | warrant-swarm | `README.md` | Add navigation to `demo-transcript.json`, `src/narrow.ts`, `src/index.ts` | `4aaea067f019` |
| 32 | pcc-cae | `QUICKSTART.md` | Add navigation to `test-data.json` | `7a48dade61b4` |
| 33 | exactodds | `README.md` | Add navigation to `receipts/provably-fair-coin-flip.receipt.json`, `gate/run-gate.sh`, `gate/GATE_REPORT.md` | `088c69e8a89f` |
| 34 | midpoint-news-agency | `docs/QUICKSTART.md` | Add navigation to `docs/HOW_TO_RUN.md`, `docs/PRINCIPLES.md` | `4b056e7f5faf` |
| 35 | quikgater | `README.md` | Add navigation to `browser-worker/src/index.ts`, `worker/src/cache.ts`, `worker/src/costlog.ts` | `d4f88a8448d7` |
| 36 | silesia-corpus-submission | `README.md` | Add navigation to `docs/PERMANENT_SILESIA_CORPUS.md`, `core/silesia_brain.py`, `core/silesia_metadata.json` | `a9f12eaec826` |
| 37 | uberaware | `README.md` | Add navigation to `LICENSE_BOX.md`, `license_box.py`, `uberaware_boxed.py` | `ef1a1f84dd91` |
| 38 | zero-range-wave-compression | `true8b/README.md` | Add navigation to `true8b/true8b_public_bench.json` | `9cd911422d1f` |
| 39 | blackjack-compression | `CONTRIBUTING.md` | Add navigation to `index.js` | `e431b69b0d6f` |
| 40 | bytemeter | `README.md` | Add navigation to `bytemeter/meter.py`, `bytemeter/ledger.py`, `bytemeter/settlement.py` | `ee680b13652f` |
| 41 | combined-gc-view | `SILESIA.md` | Add navigation to `benches/silesia-totals.json` | `211d8efc7539` |
| 42 | helix-compression-lab | `README.md` | Add navigation to `docs/helix_mathematics.md`, `docs/helix_codec_spec.md`, `docs/counterrotating_smart_frame_nca_spec.md` | `4f234ece65fc` |
| 43 | lbr1 | `GATE_031.md` | Add navigation to `splb/src/pcc.rs` | `250746d26297` |
| 44 | medical-image-codec | `ai/README.md` | Add navigation to `results/20260622-225015/paper-tables.txt`, `ai/benchmark-notes.md` | `02f8feec8074` |
| 45 | neural-pcc | `README.md` | Add navigation to `bench/silesia12-superseded-48.54M.txt` | `931bdfc59716` |
| 46 | packed-pipe | `CONTRIBUTING.md` | Add navigation to `pack_verb.py`, `tests/test_pack_verb.py` | `7c7d8dd16cd8` |
| 47 | pcc-bench | `FLY.md` | Add navigation to `run_gc_fly.sh`, `run_gc_silesia.py` | `2942fc8b8c05` |
| 48 | pccx-blocks | `README.md` | Add navigation to `bench_dev.sh`, `bench_final.sh`, `SECURITY.md` | `1740f20774b5` |
| 49 | pccx-calib | `README.md` | Add navigation to `pccx-crate/src/calib.rs`, `bench_dev.sh`, `bench_heldout.sh` | `0bf13694cc72` |
| 50 | pccx-exe | `CONTRIBUTING.md` | Add navigation to `src/arms.rs`, `src/lib.rs` | `b9d2012384ac` |
| 51 | pccx-handlers | `RESULTS_HANDLERS.md` | Add navigation to `AUDIT_PICKER.md` | `e70a946bf0e7` |
| 52 | pccx-lab | `README.md` | Add navigation to `src/adp_o1.rs`, `src/bandit.rs` | `cb9013a9496f` |
| 53 | true8b | `tg8-agent-door/README.md` | Add navigation to `tg8-agent-door/TG8_AGENT_DOOR.md`, `tg8-agent-door/tg8-agent-door.js` | `282c9fa55cc4` |
| 54 | trustream | `CONTRIBUTING.md` | Add navigation to `trustream.py`, `test_trustream.py` | `acd695c3eb4a` |
| 55 | accountable-crew | `agent-loop/README.md` | Add navigation to `agent-loop/agent_loop.py`, `agent-loop/providers.py`, `agent-loop/driver.py` | `4ac3a7ebb2f5` |
| 56 | agent-rider | `packages/agent-rider-quickstart/README.md` | Add navigation to `docs/SETTLE_SMOKE.md` | `2b6d31dc3ac8` |
| 57 | agent-rider-network | `docs/ENGINES.md` | Add navigation to `arn/passport.py`, `arn/interlink_card.py`, `app/interlink_engine.py` | `70e349c9a3a0` |
| 58 | agentbiblecodec | `bible.md` | Add navigation to `tools/filter_bible.py`, `MANIFEST.md`, `PORTING.md` | `e9af71c5471c` |
| 59 | betterment-loop | `PLAYBOOK.md` | Add navigation to `scripts/smoke_pricing.py` | `2e40c4480859` |
| 60 | blokverse | `blokz/FARCASTER.md` | Add navigation to `blokz/startup.sh`, `blokz/PUBLIC_URL.txt` | `76c4249de845` |
| 61 | conductor | `PLATFORM_PLAN.md` | Add navigation to `src/platform.ts`, `src/arn.ts` | `82714de35577` |
| 62 | cuniverse | `anchoring/README.md` | Add navigation to `anchoring/canonical.go`, `anchoring/merkle.go`, `anchoring/batch.go` | `6792261e38e9` |
| 63 | gitdepot-hub | `docs/business/roadmap-template.md` | Add navigation to `docs/business/risk-register.md` | `3b9ae35dc349` |
| 64 | great-agentic-olympiad | `wsoap/README.md` | Add navigation to `wsoap/lib/webhook/contract.ts` | `d91d0ceb827e` |
| 65 | l33tverse | `l33tsaas-starter/README.md` | Add navigation to `l33tsaas-starter/spec/00_DISCOVERY.md` | `bd7c67070e2a` |
| 66 | memoryverse | `json-chamber-sdk/CONTRIBUTING.md` | Add navigation to `json-chamber-sdk/server/checkout_server.py` | `1f9563482b8e` |
| 67 | pccverse | `neural-pcc/README.md` | Add navigation to `neural-pcc/bench/silesia12-superseded-48.54M.txt` | `aae12558e33e` |
| 68 | psi | `interlink/README.md` | Add navigation to `agents/presence.md` | `a80d04cd43cd` |
| 69 | quantum-chem-refit | `refit/C30_CPU_CHECK_2026-10-25.md` | Add navigation to `refit/cliff_results.json`, `refit/quantized.py`, `refit/common.py` | `ef2c31d23855` |
| 70 | rider-x402 | `REFUND_IMPLEMENTATION.md` | Add navigation to `test_refund.py`, `refund.py`, `server.py` | `24e00a12d0ba` |
| 71 | riderverse | `Agent-Rider/README.md` | Add navigation to `Agent-Rider/src/lib/host-chat-roster.ts` | `b703e40bc6a5` |
| 72 | slidphiagent | `FINAL-SOT-2026-10-28.md` | Add navigation to `state-of-truth/J5-2026-10-28.md` | `2173c42961af` |
| 73 | slidphilabs | `docs/outreach/README.md` | Add navigation to `docs/outreach/solo-builders-100.csv`, `docs/outreach/solo-builders-100.md`, `docs/outreach/solo-builders-100.json` | `37470f4122e8` |
| 74 | teachaid | `agent/README.md` | Add navigation to `agent/speech.py`, `agent/agent.py`, `agent/test_speech.py` | `5f956374f29c` |
| 75 | walletverse | `awlpay/exact/README.md` | Add navigation to `awlpay/exact/run_bank.sh` | `52f92299a17d` |
| 76 | exactodds | `docs/COMPILER-BACKEND-REPAIR.md` | Add navigation to `sdk/js/exact_seed_codegen.py`, `gate/run-boundary-check.sh` | `4389c1377d12` |
| 77 | midpoint-news-agency | `docs/HOW_TO_RUN.md` | Add navigation to `docs/X_ACCOUNT_SETUP.md`, `docs/PRINCIPLES.md` | `c4feac57606a` |
| 78 | quikgater | `docs/COST_TABLE.md` | Add navigation to `worker/src/payment.ts` | `9f8af405f423` |
| 79 | uberaware | `CONTRIBUTING.md` | Add navigation to `license_box.py`, `LICENSE_BOX.md`, `IP_SPLIT_AUDIT.md` | `7837c2552cd8` |
| 80 | zero-range-wave-compression | `CONTRIBUTING.md` | Add navigation to `license.mjs`, `license-box.mjs`, `server.mjs` | `4ae80d14c317` |
| 81 | bytemeter | `CONTRIBUTING.md` | Add navigation to `test_bytemeter.py`, `SECURITY.md` | `671e2ae52beb` |
| 82 | lbr1 | `JOBS.md` | Add navigation to `bench/pcc-dial-a-fail-loud.md`, `bench/pcc-dial-c-fail-loud.md` | `1a348352746f` |
| 83 | medical-image-codec | `infra/README.md` | Add navigation to `infra/template.yaml`, `infra/waf.yaml`, `infra/api/index.js` | `dc0f64002bdd` |
| 84 | neural-pcc | `docs/TRAINING.md` | Add navigation to `train/train_riser.py` | `3144000aef06` |
| 85 | pcc-bench | `SECURITY.md` | Add navigation to `run_gc_fly.sh` | `195bd419bc42` |
| 86 | pccx-blocks | `CONTRIBUTING.md` | Add navigation to `pccx-crate/Cargo.toml` | `efe16bfd3112` |
| 87 | pccx-calib | `CONTRIBUTING.md` | Add navigation to `pccx-crate/src/calib.rs`, `RESULTS_PCCX_CALIB.md` | `53c9a72e2f6b` |
| 88 | true8b | `tg8-agent-door/TG8_AGENT_DOOR.md` | Add navigation to `tg8-agent-door/tg8-agent-door.js` | `bc730f17aace` |
| 89 | accountable-crew | `mandate-gate/README.md` | Add navigation to `mandate-gate/gate.py`, `mandate-gate/paid_call.py`, `mandate-gate/ethsig.py` | `ab4edaa44430` |
| 90 | agent-rider | `README.md` | Add navigation to `src/lib/host-chat-roster.ts` | `57479f4321bf` |
| 91 | agent-rider-network | `dropins.md` | Add navigation to `dropins.json` | `30673712fefb` |
| 92 | agentbiblecodec | `CONTRIBUTING.md` | Add navigation to `bible-index.json`, `bible.md` | `96d02239e034` |
| 93 | betterment-loop | `SECURITY.md` | Add navigation to `PRICING.md` | `0ed150107797` |
| 94 | cuniverse | `transparency/README.md` | Add navigation to `transparency/verify.sh` | `43ba99e7f78c` |
| 95 | gitdepot-hub | `docs/process/development-workflow.md` | Add navigation to `tests/manual_test_api.py` | `699636213617` |
| 96 | great-agentic-olympiad | `docs/BENCHMARKS.md` | Add navigation to `harness/gao.mjs`, `harness/manifest.json` | `84b7fedb8f29` |
| 97 | l33tverse | `l33tsaas/README.md` | Add navigation to `l33tsaas/lib/catalog.js`, `l33tsaas/lib/claims.js`, `chaseflow-invoices/lib/plan.ts` | `62023a60eade` |
| 98 | memoryverse | `json-chamber-sdk/SECURITY.md` | Add navigation to `json-chamber-sdk/server/checkout_server.py` | `2d0c77695d95` |
| 99 | pccverse | `pulsar-best/README.md` | Add navigation to `pulsar-best/BENCH_SILESIA_CALGARY.csv`, `pulsar-best/LICENSE-CHANGE.md` | `155d277b36dd` |
| 100 | psi | `persist/README.md` | Add navigation to `persist/usage-line.py`, `persist/test_usage_line.py`, `persist/savings.py` | `57d48d398722` |
| 101 | quantum-chem-refit | `refit/C30_STEPS1-4_2026-10-25.md` | Add navigation to `refit/naive_rounding.json`, `refit/cliff_check.py` | `2a2ac527252c` |
| 102 | riderverse | `Agent-Rider/docs/AMP_INTEGRATION_SKETCH.md` | Add navigation to `Agent-Rider/docs/PAYMENT_PATHS.md` | `e806b8309ea8` |
| 103 | slidphilabs | `docs/site/README.md` | Add navigation to `docs/site/server.mjs`, `docs/site/api/lib/call-doors.mjs`, `docs/site/test/site-smoke.test.mjs` | `df278f014b48` |
| 104 | teachaid | `docs/CURRICULUM_ALIGNMENT.md` | Add navigation to `lib/ge-rubric.js` | `6c11508e84c1` |
| 105 | walletverse | `awlpay/docs/conversation-export-2026-09-27.md` | Add navigation to `awlpay/docs/fee-manager-spec.md` | `b14829e4f088` |
| 106 | exactodds | `paper/OPERATOR_ONEPAGER.md` | Add navigation to `paper/PAPER.md`, `gate/run-gate.sh` | `311dfa10db51` |
| 107 | midpoint-news-agency | `docs/REVIEW_BATCH_TEMPLATE.md` | Add navigation to `docs/PRINCIPLES.md` | `3370b13294ef` |
| 108 | quikgater | `docs/SETTLE_HOP.md` | Add navigation to `worker/src/payment.ts` | `8bc0b42a4447` |
| 109 | uberaware | `IP_SPLIT_AUDIT.md` | Add navigation to `license_box.py` | `59909d6b255b` |
| 110 | zero-range-wave-compression | `FREE_KEYS.md` | Add navigation to `PRICING.md` | `ae28342b0eed` |
| 111 | lbr1 | `bench/SCOREBOARD.md` | Add navigation to `bench/kernel-pack-v1-scoreboard.csv` | `914711e4acf6` |
| 112 | medical-image-codec | `web/README.md` | Add navigation to `web/mic-decoder.js`, `web/mic-decoder.min.js`, `web/index.html` | `f802f2089a8f` |
| 113 | neural-pcc | `CONTRIBUTING.md` | Add navigation to `COMMERCIAL.md` | `b3bf643a5aa6` |
| 114 | true8b | `automation/conversion/CONVERSION_INSTRUMENTATION.md` | Add navigation to `automation/conversion/conversion-stub.js` | `a714bc1e11a6` |
| 115 | accountable-crew | `receipts/README.md` | Add navigation to `receipts/receipts.py` | `47d3bea8ded9` |
| 116 | agent-rider | `docs/AMP_MILESTONE.md` | Add navigation to `src/lib/amp-settle-adapter.ts` | `b7a8d22ae4a7` |
| 117 | agent-rider-network | `ONE_STOP_SHOP.md` | Add navigation to `app/auth.py`, `app/tokens.py`, `app/payments.py` | `b510b32b0715` |
| 118 | agentbiblecodec | `MANIFEST.md` | Add navigation to `PORTING.md`, `tools/check_ports.py`, `tools/filter_bible.py` | `21067758d576` |
| 119 | betterment-loop | `WORKUP-2026-11-30.md` | Add navigation to `BETTERMENT-33.md` | `2a18311932c1` |
| 120 | cuniverse | `examples/agent/README.md` | Add navigation to `examples/agent/manifest.json`, `examples/agent/host/lawgen.py`, `examples/agent/host/run_agent.py` | `0a84010deb27` |
| 121 | gitdepot-hub | `docs/team/knowledge-management.md` | Add navigation to `docs/README.md`, `docs/team/onboarding-guide.md` | `9ff294052092` |
| 122 | great-agentic-olympiad | `CHARTER.md` | Add navigation to `harness/gao.mjs`, `harness/manifest.json` | `208996a82993` |
| 123 | memoryverse | `pmcp/SPEC-MEMORY.md` | Add navigation to `pmcp/SPEC.md` | `ba735ced0362` |
| 124 | pccverse | `swarm-nca/README.md` | Add navigation to `swarm-nca/swarm_nca.py`, `swarm-nca/engine.ts`, `swarm-nca/bits.ts` | `9af0932f1002` |
| 125 | psi | `persist/memory/README.md` | Add navigation to `persist/memory/layers.md`, `persist/memory/provenance.md`, `persist/memory/ttl.md` | `a141854179d3` |
| 126 | quantum-chem-refit | `refit/PHASE0_REPORT.md` | Add navigation to `refit/probe.py`, `refit/probe_results.json`, `refit/common.py` | `72f3bd99349f` |
| 127 | riderverse | `Agent-Rider/CONTRIBUTING.md` | Add navigation to `Agent-Rider/docs/SETTLE_SMOKE.md` | `488ef0305147` |
| 128 | slidphilabs | `docs/slidphiclepedia/README.md` | Add navigation to `docs/slidphiclepedia/index.md` | `6f6424d675ac` |
| 129 | teachaid | `docs/SCHOOL_PILOT.md` | Add navigation to `lib/plans.js`, `lib/pilot-offer.js`, `lib/limits.js` | `5bf824abb643` |
| 130 | walletverse | `agenTill/CONTRIBUTING.md` | Add navigation to `agenTill/core/platformFee.js`, `agenTill/server/middleware.js`, `agenTill/sdk/agentill.js` | `5a10e4c5587c` |
| 131 | exactodds | `paper/PAPER.md` | Add navigation to `receipts/provably-fair-coin-flip.receipt.json`, `gate/run-gate.sh`, `paper/OPERATOR_ONEPAGER.md` | `e0f9ee07fd75` |
| 132 | quikgater | `docs/TITLE_AND_COST_SCAFFOLD.md` | Add navigation to `worker/src/title.ts`, `worker/src/cost_estimate.ts` | `b4e2378c9bf1` |
| 133 | zero-range-wave-compression | `PRICING.md` | Add navigation to `license.mjs` | `9ccba36b79cd` |
| 134 | medical-image-codec | `scripts/pacs-ingest/README.md` | Add navigation to `scripts/pacs-ingest/select_idc.py`, `scripts/pacs-ingest/upload_s3.py`, `web/pacs-dashboard.html` | `b0bc695f82e9` |
| 135 | true8b | `automation/rider-402/RIDER_402_SURFACE.md` | Add navigation to `automation/rider-402/rider-402-stub.js` | `d611a2289b54` |
| 136 | accountable-crew | `sponsors/README.md` | Add navigation to `sponsors/zetaris_client.py`, `sponsors/zetaris-evidence/freemium-git-commit.txt`, `sponsors/zetaris-evidence/image-access-probe-2026-10-22.md` | `4098079a04e8` |
| 137 | agent-rider | `docs/AMP_SANDBOX.md` | Add navigation to `src/lib/amp-mandate-shape.mjs`, `src/lib/amp-settle-adapter.ts` | `f112807c9b84` |
| 138 | agent-rider-network | `PERF.md` | Add navigation to `bench_arn_os.py` | `e41f8cee6d0b` |
| 139 | agentbiblecodec | `NOTATION.md` | Add navigation to `studybook/studybook.md`, `tools/annotate.py` | `91e6f3543c90` |
| 140 | cuniverse | `examples/onchain/README.md` | Add navigation to `tests/proof_clarity.rs`, `tests/proof_cadence.rs`, `docs/ONCHAIN.md` | `08616782b145` |
| 141 | gitdepot-hub | `docs/technical/architecture-overview.md` | Add navigation to `aws/gitdepot-ec2.yaml`, `monitor/metrics.sh`, `monitor/healthcheck.sh` | `88445a547fea` |
| 142 | great-agentic-olympiad | `CONTRIBUTING.md` | Add navigation to `data/olympiad.json` | `b7c1b5f5c568` |
| 143 | pccverse | `docs/BENCHMARKS.md` | Add navigation to `trustream/trustream.py`, `swarm-nca/swarm_nca.py`, `neural-pcc/npcc/api.py` | `f404a1c4abfb` |
| 144 | psi | `DEMO.md` | Add navigation to `legacy/successor.md` | `c3bb7b6f1641` |
| 145 | quantum-chem-refit | `refit/quantum-l5-2026-10-31.md` | Add navigation to `refit/C30_CPU_CHECK_2026-10-25.md`, `refit/C30_STEPS1-4_2026-10-25.md`, `refit/quantized.py` | `ab8392c78eb3` |
| 146 | riderverse | `riderxl/BUILD_REPORT.md` | Add navigation to `riderxl/KIMI_REVIEW.md`, `riderxl/chat/permissions.py`, `riderxl/chat/server.py` | `d95eebf7330e` |
| 147 | slidphilabs | `docs/validation/README.md` | Add navigation to `docs/validation/bench.sh`, `docs/validation/analyze.py`, `docs/validation/persist_swebench.py` | `dc6de846eb40` |
| 148 | teachaid | `CONTRIBUTING.md` | Add navigation to `lib/slidPhiPack.js`, `builtin-books.js`, `curriculum-enrichment.js` | `4caf87fedf7f` |
| 149 | walletverse | `alexa-pay-mcp/CONTRIBUTING.md` | Add navigation to `alexa-pay-mcp/src/alexa_pay_mcp/server.py` | `39a1da72b21e` |
| 150 | exactodds | `sdk/js/test/ARITHMETIC-FIX-CANDIDATE.md` | Add navigation to `sdk/js/test/NUMERIC-PARITY.md` | `1f4135aaf6a8` |
| 151 | quikgater | `CONTRIBUTING.md` | Add navigation to `worker/src/index.ts`, `worker/package.json` | `02a6b0039bee` |
| 152 | zero-range-wave-compression | `SECURITY.md` | Add navigation to `license.mjs`, `server.mjs` | `8a4188e3f745` |
| 153 | medical-image-codec | `docs/ai-pipeline.md` | Add navigation to `web/pacs-runner.mjs`, `web/scripts/vendor-onnx.sh`, `infra/template.yaml` | `3da3e87f3c7d` |
| 154 | accountable-crew | `sponsors/sources/README.md` | Add navigation to `sponsors/sources/catalog.csv`, `sponsors/sources/rider_tasks_export.csv`, `sponsors/sources/spend_ledger.csv` | `f84780d5a63e` |
| 155 | agent-rider | `docs/BUILD_OUT_2026-09-09.md` | Add navigation to `src/lib/identity.ts`, `src/lib/client-session.ts` | `9285ee8bca65` |
| 156 | agent-rider-network | `PRODUCT.md` | Add navigation to `arn/mandate_chain.py`, `docs/WEBHOOK.md`, `app/ops.py` | `d3fee9483cd8` |
| 157 | agentbiblecodec | `PORTING.md` | Add navigation to `bible-index.json` | `9f335752c6e7` |
| 158 | cuniverse | `examples/proof-deferred/README.md` | Add navigation to `tests/proof_deferred.rs` | `aee522557162` |
| 159 | gitdepot-hub | `docs/technical/security-policy.md` | Add navigation to `tests/test_compression.py` | `37aa66396761` |
| 160 | great-agentic-olympiad | `SECURITY.md` | Add navigation to `agents.json`, `data/olympiad.json` | `1f46c8eb5cc7` |
| 161 | pccverse | `pulsar-best/CONTRIBUTING.md` | Add navigation to `pulsar-best/LICENSE-CHANGE.md`, `pulsar-best/BENCH.md`, `pulsar-best/COMMERCIAL.md` | `766f010f8ab2` |
| 162 | psi | `meter-report.md` | Add navigation to `persist/savings.py` | `89d3af1aad72` |
| 163 | quantum-chem-refit | `refit/TRACK1_SCAFFOLD_NOTES.md` | Add navigation to `refit/quantized.py`, `refit/test_quantized.py`, `refit/naive_rounding.json` | `5f099b95ef74` |
| 164 | riderverse | `riderxl/FINDINGS-LEDGER.md` | Add navigation to `riderxl/KIMI_REVIEW.md`, `riderxl/chat/auth.py` | `3710f82cf7e0` |
| 165 | slidphilabs | `docs/site/api/README.md` | Add navigation to `docs/site/api/hq.js`, `docs/site/api/lib/hq-slug.mjs`, `docs/site/api/hq.test.mjs` | `3c1765d1add9` |
| 166 | walletverse | `awlpay/BUILD_REPORT.md` | Add navigation to `awlpay/server/fees.py`, `awlpay/tests/test_x402.py`, `awlpay/server/ethsig.py` | `51855cd30992` |
| 167 | exactodds | `sdk/js/test/NUMERIC-PARITY.md` | Add navigation to `verifier/verifier.html` | `5c4490ae9848` |
| 168 | quikgater | `LEGAL_REVIEW_REQUEST_LAYER3.md` | Add navigation to `browser-worker/src/hardFallback.ts`, `TERMS_OF_SERVICE_DRAFT.md` | `566f270fd0c6` |
| 169 | zero-range-wave-compression | `tru8-drive/ORIGIN.md` | Add navigation to `tru8-drive/tru8.py`, `tru8-drive/TRU8_V3.7_CLEAN.py`, `tru8-drive/tru8_chamber_verified.py` | `0001bb0250a6` |
| 170 | medical-image-codec | `docs/benchmarks.md` | Add navigation to `cmd/mic-compress/main.go` | `51f0c8e24b24` |
| 171 | accountable-crew | `CHAIN_PROOF_PLAN.md` | Add navigation to `agent-loop/agent_loop.py` | `baa94a0addc4` |
| 172 | agent-rider | `docs/CUNI_CITIZEN_GATE.md` | Add navigation to `src/lib/cuni-citizen-gate.ts`, `src/lib/cuni-citizen-receipt-store.ts`, `src/lib/cuni-studio-pass.ts` | `17870da63146` |
| 173 | agent-rider-network | `SECURITY.md` | Add navigation to `host/server.py` | `2b9502570ede` |
| 174 | agentbiblecodec | `studybook/studybook.md` | Add navigation to `tools/annotate.py` | `24a951c36adc` |
| 175 | cuniverse | `examples/proof-firmware/README.md` | Add navigation to `examples/proof-firmware/promote.sh` | `da18d4fcfb70` |
| 176 | pccverse | `swarm-nca/SWARM-NCA-NOTES.md` | Add navigation to `swarm-nca/swarm_nca.py`, `swarm-nca/engine.ts`, `swarm-nca/bits.ts` | `cc9ebab0814b` |
| 177 | psi | `SELL-KIT.md` | Add navigation to `DEMO.md`, `retrieval/score.py` | `559a4cbe15dd` |
| 178 | riderverse | `riderxl/KIMI_REVIEW.md` | Add navigation to `riderxl/identity/test_identity.py`, `riderxl/chat/permissions.py` | `a1a9f632cad3` |
| 179 | slidphilabs | `docs/site/voice-agent/README.md` | Add navigation to `docs/site/voice-agent/instructions.md`, `docs/site/voice-agent/requirements.txt` | `837145d66888` |
| 180 | walletverse | `awlpay/CONTRIBUTING.md` | Add navigation to `awlpay/server/fees.py`, `awlpay/tests/test_awlpay.py`, `awlpay/tests/test_chains.py` | `9162fa5959f9` |
| 181 | medical-image-codec | `docs/htj2k-comparison.md` | Add navigation to `ojph/htj2k_fair_comparison_test.go`, `ojph/mic_c_test.go` | `092f55c0dba0` |
| 182 | agent-rider | `docs/CUNI_INTEGRATION.md` | Add navigation to `src/lib/tasks.ts` | `678af6384c38` |
| 183 | agent-rider-network | `arn/BRIDGE.md` | Add navigation to `arn/governor.py`, `arn/cachelint.py`, `arn/loopbreaker.py` | `664eafba5b61` |
| 184 | cuniverse | `examples/proof-solana/README.md` | Add navigation to `docs/SOLANA.md` | `3be7830407bc` |
| 185 | pccverse | `zero-range-wave-compression/PRICING.md` | Add navigation to `zero-range-wave-compression/license.mjs` | `ee014e0258cc` |
| 186 | psi | `SETUP-OUTSIDE.md` | Add navigation to `identity.md`, `goals.md`, `env-model.json` | `cc75c200fec1` |
| 187 | riderverse | `riderxl/chat/BUILD_LOG.md` | Add navigation to `riderxl/chat/agent.py`, `riderxl/chat/permissions.py`, `riderxl/chat/index.html` | `755eba739c03` |
| 188 | slidphilabs | `docs/products/conductor/demo/README.md` | Add navigation to `docs/products/conductor/demo/01-demo-script-3min.md`, `docs/products/conductor/demo/02-demo-script-60s.md`, `docs/products/conductor/demo/03-demo-checklist.md` | `9de2afdec744` |
| 189 | walletverse | `awlpay/DEPLOY.md` | Add navigation to `awlpay/server/app.py`, `awlpay/fly.toml`, `awlpay/server/chamber.py` | `196b6667c747` |
| 190 | medical-image-codec | `docs/jpegls-comparison.md` | Add navigation to `ojph/charls.go`, `ojph/jpegls_comparison_test.go`, `ojph/mic_c_test.go` | `2dc9d2d212d0` |
| 191 | agent-rider | `docs/CUNIRIDER.md` | Add navigation to `src/lib/cuni-citizen-gate.ts` | `39f179b0572e` |
| 192 | agent-rider-network | `arn/FIRST_RELEASE.md` | Add navigation to `arn/BRIDGE.md` | `1036c0af8eae` |
| 193 | cuniverse | `anchoring/examples/sepolia-poc/README.md` | Add navigation to `anchoring/examples/sepolia-poc/batch.json` | `5fce71817aa7` |
| 194 | psi | `token-economy.md` | Add navigation to `persist/savings.py` | `9ec5549c251a` |
| 195 | riderverse | `riderxl/identity/BUILD_LOG.md` | Add navigation to `riderxl/identity/core.py`, `riderxl/identity/test_identity.py`, `riderxl/identity/API.md` | `d39987eb7513` |
| 196 | slidphilabs | `docs/products/cuni/golden/README.md` | Add navigation to `docs/products/cuni/golden/golden_receipt.json`, `docs/products/cuni/golden/golden_issuer_pubkey.txt` | `7b3342e2022d` |
| 197 | walletverse | `awlpay/ENTRY_README.md` | Add navigation to `awlpay/server/paypal.py`, `awlpay/server/router.py`, `awlpay/server/oracle.py` | `9c4adaa4a334` |
| 198 | medical-image-codec | `docs/jxl-comparison.md` | Add navigation to `ojph/jxl.go`, `ojph/jxl_comparison_test.go`, `ojph/mic_c_test.go` | `274c4621919b` |
| 199 | agent-rider | `docs/DM_HOSTCHAT_STATUS.md` | Add navigation to `src/app/api/mcp/route.ts`, `src/app/chat/page.tsx`, `src/lib/host-chat-roster.ts` | `4b9e196eb0dd` |
| 200 | agent-rider-network | `evidence/control_map.md` | Add navigation to `evidence/risk_register.md`, `evidence/risk_register.json`, `evidence/incident_workflow.py` | `1a4c2652f9ae` |
| 201 | cuniverse | `examples/onchain/cairo/README.md` | Add navigation to `src/codegen_cairo.rs`, `tests/proof_cairo.rs` | `3f3d8e84a606` |
| 202 | psi | `agents/protocol.md` | Add navigation to `interlink/PROTOCOL.md` | `d19b037f51e0` |
| 203 | riderverse | `riderxl/spend/BUILD_LOG.md` | Add navigation to `riderxl/spend/mock_awlpay.py`, `riderxl/spend/seal.py`, `riderxl/spend/service.py` | `2e9efa537920` |
| 204 | slidphilabs | `docs/site/api/lib/README.md` | Add navigation to `docs/site/api/lib/cuni-calls.test.mjs`, `docs/site/api/lib/usage-meter.test.mjs`, `docs/site/api/lib/exactodds.test.mjs` | `943f9541779b` |
| 205 | walletverse | `awlpay/PERF.md` | Add navigation to `awlpay/PRICING.md` | `4b4c51700ef6` |
| 206 | medical-image-codec | `docs/native-optimizations.md` | Add navigation to `ojph/mic_c.go`, `ojph/mic_c_test.go` | `178a435acc6f` |
| 207 | agent-rider | `docs/HOST_ATTESTATION.md` | Add navigation to `src/lib/attestation-evidence.mjs`, `src/lib/sealed-ride-envelope.mjs` | `4bca9f91f683` |
| 208 | agent-rider-network | `evidence/incident_workflow.md` | Add navigation to `evidence/incident_workflow.py`, `evidence/incident_records.json` | `3243211ec321` |
| 209 | cuniverse | `examples/onchain/vyper/README.md` | Add navigation to `src/codegen_vyper.rs`, `tests/proof_vyper.rs` | `043bfc3aa1ed` |
| 210 | psi | `handoff/open.md` | Add navigation to `gates/run-gated.sh`, `gates/preflight.sh` | `a65e2e107d54` |
| 211 | slidphilabs | `gid/README.md` | Add navigation to `gid/gid.py`, `gid/products.registry.json` | `e9fad0c9c004` |
| 212 | walletverse | `awlpay/PRICING.md` | Add navigation to `awlpay/server/fees.py`, `awlpay/server/app.py`, `awlpay/tests/test_pricing.py` | `ef65879daf6f` |

## AwLPay x22

Seal: `WalletVerse/awlpay/BETTERMENT-22.md` - landed in WalletVerse

0. Audit (Pass 0)
## Pass 0 - Audit (complete)
01. [DONE] [P0] `docs/site/awlpay.html` - real rails; drop Tron/BTC/Lightning/Stellar/BSC; price-lock honesty
02. [DONE] [P0] README / llms / CITATION - host DNS NXDOMAIN; no false Live / revenue claim
03. [DONE] [P0] `skills/awlpay/SKILL.md` - Python `/api/pay/*` product; honest install; rails table
04. [DONE] [P0] README - remove duplicate 25¢ execute steps; `AWL_PAY_TO` -> 1¢
05. [DONE] [P0] DEPLOY.md + fly.toml + create-machine.py - status vs DNS; retire `AWL_TEST_MODE` env
06. [DONE] [P0] Soft-import `xrpl-py`; test skip; README Test baseline + requirements note
07. [DONE] [P0] Expand `.gitignore` (secrets, caches, dist)
08. [DONE] [P1] NOTICE + CHANGELOG + PERF + `pyproject.toml` version stamp
09. [DONE] [P1] README - `js-sdk/` dist-only honesty
10. [DONE] [P1] README - `sdk/` speaks `/api/pay/*` (was wrong `/v1` note)
11. [DONE] [P1] openapi.yaml - current `/api/pay/*` + 1¢ + host note
12. [DONE] [P1] Site/memory/skill - fresh quote at execute; oracle out of scope
13. [DONE] [P1] `docs/any-asset.md` - DESIGN-ONLY / ARCHIVE banner
14. [DONE] [P1] llms.txt - CCIP as path placeholder, not settled bridge
15. [DONE] [P1] ENTRY_README - relative/repo paths; suite-count pointer
16. [DONE] [P1] SECURITY.md - oracle OOS; relayer key + replay limits; drop fake npm/PyPI scope
17. [DONE] [P1] Site quote form - `Content-Type: application/json`; dead-host UX
18. [DONE] [P2] README Test baseline section (date + command); scrub Green claim
19. [DONE] [P2] Drop npm/PyPI badges until packages publish
20. [DONE] [P2] 1¢ sweep in DEPLOY / env copy (historical PRICING "replaced 25¢" kept)
21. [DONE] [P2] Shared rails table across site / skill / llms / memory
22. [DONE] [P2] Strip unimplemented any-chain / gasless marketing from site; seal + verify

## Rider PQ Sentinels 0

Seal: `rider-pq-sentinels/BETTERMENT-SENTINELS-0.md` - shipped note (no numbered passes)

(no numbered pass lines extracted; headings:)
- # BETTERMENT - Rider PQ Sentinels v0.1.0
- ## Shipped
- ## Honesty
- ## Next (needs go)

## Book TXT-8

Seal: `Documents/agentic-security-1000-book/BETTERMENT-TXT-8.md` - document loop

## Passes

## Fellowship papers log

Seal: `fellowship-papers/BETTERMENT_LOG.md` - cycle log, shared definition

## Pass definitions
| 1 | Fact verification | Resolve every DOI/URL/series ID; mark CONFIRMED / PARTIAL / UNCONFIRMED / FALSE |
| 2 | Math & consistency | Recompute % changes, tone grids, coded bitrates, envelope arithmetic |
| 3 | Citation hygiene | Prefer DOIs; name BLS/FRED series; name biomarker type (PET vs plasma) |
| 4 | Structure | Status banner | abstract | methods | body | limitations | sources |
| 5 | Register | Professional fellowship voice; remove sales, donate SKUs, hackathon tone |
| 6 | Claim vs evidence | Label synthesis / planning envelope / design note; no invented measurements |
| 7 | Cross-check | Series mixing, double-counting, scope mismatches, accessibility of tables |
| 8 | Final polish | As-of dates, affirmative prose, reproducible source list, version stamp |

## Lab x44 (2026-12-07)

Seal: `SlidPhiLabs/docs/lab-ledger/BETTERMENT-LAB-44.md` - landed + deployed

| 01 | SlidPhiLabs `*.sh` LF pin | .gitattributes; 8 CRLF scripts normalized by policy |
| 02 | mcp-card.mjs already-current false-fail fixed | `mcp card OK: 106 tools, 13 catalogs, 80 commerce` exit 0 |
| 03 | blog.json covers Dec-7 posts | verified 14 entries incl. both posts - no change needed |
| 04 | phi-rest `files` field | package.json updated; pack contents scoped to src+docs |
| 05 | spl-pay-per-suite suite | npm test exit 0 |
| 06 | spl-model-pay suite | npm test exit 0 |
| 07 | lab-board rider-api suite | npm test exit 0 |
| 08 | lab-board cuni-api suite | npm test exit 0 |
| 09 | lab-board db test wiring | already wired (@slidphi/db); verified 6/6 in Rest sprint |
| 10 | site llms.txt date + lead verify | Updated 2026-12-07; ArN->CuNi line intact |
| 11 | ArN LICENSE (AGPL-3.0 + commercial) | lead repo had NO license at root; added, `b369bea` |
| 12 | ArN agents.txt parity date | 2026-12-02 -> 2026-12-07 |
| 13 | ArN ONE_STOP_SHOP SDK row truth | "no public SDK" -> @slidphi/sdk 0.2.0, publish pending OTP |
| 14 | ArN PERF suite count | appended "175 passed (2026-12-07)" measured line |
| 15 | ArN llms.txt date | 2026-12-06 -> 2026-12-07, version 0.9.8-os = live healthz |
| 16 | CuNIverse `*.sh` LF pin | 15 scripts; .gitattributes `81e8331` |
| 17 | CuNi exactness README compiler resolution | documents CUNI_BIN order from the Dec-7 fix |
| 18 | CuNIverse npm test wires pytest | 16 passed, 3 skipped via `npm test` |
| 19 | gitdepot `*.sh` LF pin | .gitattributes `72b7f40` |
| 20 | gitdepot members_new.json UTF-16->UTF-8 | local data file; JSON loads; untracked by design (GAP-DEP-001) |
| 21 | gitdepot gap score | `gap_scan.py score`: 0 blocking at threshold 15, exit 0 |
| 22 | slidphi-mcp-services audit fix | 1 critical -> 0 vulnerabilities, `7675d67` |
| 23 | Agent-Rider zod 3->4.6.7 | audit 1 high -> 0 total; root+pkg tests green, `094fed0`. Full Next build not re-run - flagged |
| 24 | shard-tsdb epoch-ms bug + round-trip test | range returned 0/64 on epoch-ms; block-relative timestamps fix; test green; example 64/64, `a02af52` |
| 25 | slidphi-mcp-services stdio smoke test | live handshake + tools/list pass; skips honestly when x402 door down |
| 26 | PCC strand public-API tests | +3 integration tests (13 total green incl. 10 pre-existing unit), `d1820fc` |
| 27 | warrant-crossmint demo verify | demo.py exit 0: over-budget DENIED, widening REJECTED |
| 28 | rider-x402 pytest-collectible | script checks tally-asserted; 1 passed under pytest, script mode kept, `3d2d313` |
| 29 | Agent-Rider root npm test | wires packages/agent-rider (40) + quickstart; exit 0 |
| 30 | spl-acn suite | 42 pass / 0 fail - no fix needed |
| 31 | unity-pqc-cuni LICENSE set | dual-license files, identifiers corrected (local-only dir, no git) |
| 32 | rider-pq-sentinels LICENSE set | matches LicenseRef-SlidPhi-Commercial pyproject (local-only dir) |
| 33 | psi SECURITY.md | private-report + vault rules, `6eb4129` |
| 34 | spl-acn SECURITY.md | same standard text, `312b869` |
| 35 | warrant-crossmint SECURITY.md | `6bc9c28` |
| 36 | hardening-loop README index | Fleet-3 current, `b4c737c` (local remote-less repo) |
| 37 | psi observatory Dec-7 entries | 2 non-meter experience entries appended |
| 38 | lab-depot INVENTORY.md | 17 folders indexed (local-only dir) |
| 39 | SLIDphiAGENT COMMS receipt | post 28 per repo convention, `074f7e1` |
| 40 | PSI interlink standing order | announce `a793af8f`, peers live, recv own inbox, send to grok `06f61c43` |
| 41 | Quikgater worker contract | root 400 , unpaid `/?url=` 402  - matches api/quikgater.js contract, no fix |
| 42 | Uptime workflow health | latest runs success (15:00Z today) - no fix |
| 43 | BlokVerse `*.sh` LF pin | `c00ec0d` |
| 44 | PCCVerse `*.sh` LF pin | `8a87efd` |

## Lab x22 full seal (extracted from branch)

## Pass 0 - Audit
## Passes 1-22
| 1 | `eddafade` | `/products` PSI card -> 500 sessions + 50M tokens saved | PERsiST on sale |
| 2 | `a7df7603` | `/products` TeachAid -> suspended / not on sale |
| 3 | `c8c2845f` | Dead `psi.slidphilabs.com` -> `/persist` |
| 4 | `6591762e` | `buy.js` PERsiST unset -> on sale $0.25/session + $1/1M |
| 5 | `ef1add2e` | Warrant year CTA -> `warrant-addon-year` |
| 6 | `1508565a` | `pps/index.html` once per address (match `pps.html`) |
| 7 | `bd9b5751` | Lab Pass $899 in agent-rider skill + root `package.json` |
| 8 | `12ab59fa` | TeachAid agent / AdSwarm / skill -> suspended residual |
| 9 | `7454ae15` | `slid-llm` corpus raised book + PERsiST on sale |
| 10 | `1383e582` | Ledger financial/b2b PSI/Chamber -> Meter $79/$790 | Org $199 | Embed $990 | Lab Pass $899 |
| 11 | `9c7e64d8` | `robots.txt` allow `/pay` (sitemap + meta agree) |
| 12 | `30f2e683` | `agents.txt` 4a SPL-ArN-pilot2026 `/claim` |
| 13 | `b3614a46` | `chrome.js` on `/persist` + `/hq` (?v=58) |
| 14 | `8dc2875e` | `llms.txt` mojibake -> ASCII placeholders |
| 15 | `0b96960f` | `wiki/pcc` once per address lifetime |
| 16 | `799d3203` | `wiki/psi` PERsiST on sale (drop unset) |
| 17 | `c8843a7c` | compare/demos/press free-window once per address + press PERsiST on sale |
| 18 | `7461701e` | GitDepot buy CTAs + `gitdepot` / `gitdepot-year` SKUs in pricing.json |
| 19 | `ad4672b8` | slidphi-labs skill PSI-first + new `docs/agent-skills/psi/SKILL.md` |
| 20 | `2111422c` | Ledger suite $0.25/GB | Warrant $8/$80 | STATUS.md PSI-first |
| 21 | `c0731c04` | `licensing.json` Embed $990 | hand-sync `assets/pricing-data.mjs` |
| 22 | `9cea287b` | `SECURITY.md` supported-versions + PERF/abuse stamp |

## Branch-only loops (commit subjects)


## CuNi x57 per-pass commits (branch betterment/x57-cuni-whole)

- d8b97b9 betterment(cuni): x57 pass 57 - UNIVERSE Tap prebuilt honesty
- 03b1d0e betterment(cuni): x57 pass 56 - GETTING_STARTED clone CuNIverse
- 7352c08 betterment(cuni): x57 pass 55 - CHANGELOG 0.10.0 release matrix five-target honesty
- 8649085 betterment(cuni): x57 pass 54 - anchoring README v0.10.0/transparency companion
- 8e84161 betterment(cuni): x57 pass 53 - transparency README in-tree arm + CuNIverse
- 3e6d7ce betterment(cuni): x57 pass 52 - homebrew SECURITY upstream CuNIverse
- 733da7e betterment(cuni): x57 pass 51 - homebrew CONTRIBUTING tag example v0.10.0
- 28cf102 betterment(cuni): x57 pass 50 - playground PROTOCOL+llms CuNIverse links
- e1bf7f0 betterment(cuni): x57 pass 49 - protocol.json GitHub links CuNIverse
- bdf49f9 betterment(cuni): x57 pass 48 - PROTOCOL.md source GitHub CuNIverse
- 383fae4 betterment(cuni): x57 pass 47 - ARMS Tap prebuilt + CuNIverse pin
- 8b71265 betterment(cuni): x57 pass 46 - agents.json github CuNIverse
- e77b9e5 betterment(cuni): x57 pass 45 - robots.txt CuNIverse + v0.10.0/catalog
- 96aa658 betterment(cuni): x57 pass 44 - skill.py money-seat vs DEFAULT_SEATS note
- 91c02c7 betterment(cuni): x57 pass 43 - examples/onchain README pin 0.10.0
- 8a9443f betterment(cuni): x57 pass 42 - CITATION.cff repository CuNIverse (keep 0.10.0)
- b5efbd3 betterment(cuni): x57 pass 41 - Cargo.toml repository/docs CuNIverse
- 5cd578a betterment(cuni): x57 pass 40 - PERF.md App Control 4551 notice
- 55eeb30 betterment(cuni): x57 pass 39 - examples/agent README 0.10.0 + python note
- 7b3206a betterment(cuni): x57 pass 38 - package.json repository CuNIverse (0.10.0 AGPL)
- 2b65220 betterment(cuni): x57 pass 37 - agents.txt PassDocs CuNIverse + tag/catalog
- 5d967ac betterment(cuni): x57 pass 36 - playground llms.txt CuNIverse + install tag
- d9758d8 betterment(cuni): x57 pass 35 - REMOVED_FAT archive banner live catalog 53
- ec03a07 betterment(cuni): x57 pass 34 - M2 milestone archive note (53 not 144)
- 90d5f59 betterment(cuni): x57 pass 33 - M1 milestone archive note (53 not 144)
- a28c4e5 betterment(cuni): x57 pass 32 - AGENTS.md UTF-8 + CuNIverse pins
- 70e6696 betterment(cuni): x57 pass 31 - ONCHAIN install tag pin v0.10.0
- b27ad4f betterment(cuni): x57 pass 30 - BANK+FINANCIAL install tag pins v0.10.0
- f7214c3 betterment(cuni): x57 pass 29 - COMMERCIAL SKU $490 sync with LICENSE-FAQ
- 3141d35 betterment(cuni): x57 pass 28 - agent_lib python3->python fallback
- cb3dbd0 betterment(cuni): x57 pass 27 - check.rs lowering vs onchain honesty comment
- fb645d6 betterment(cuni): x57 pass 26 - skills install pin 0.10.0 + money-seat note
- 4bd2454 betterment(cuni): x57 pass 25 - CONTRIBUTING clone CuNIverse + v0.10.0 pin
- 3b17a75 betterment(cuni): x57 pass 24 - HANDOFF bank wired + 0.10.0 CuNIverse pins
- b38f595 betterment(cuni): x57 pass 23 - llms.txt transparency points to in-tree arm
- d91467b betterment(cuni): x57 pass 22 - playground Dockerfile ARG CUNI_PUBLIC_TAG=0.10.0
- 69c4bee betterment(cuni): x57 pass 21 - hosted check price $0.05 SoT in FINANCIAL+README
- ac30330 betterment(cuni): x57 pass 20 - route cuni bank --help after dispatch (exit 2)
- 5d88848 betterment(cuni): x57 pass 19 - emit write I/O failures exit 1 not 2
- 83905ce betterment(cuni): x57 pass 18 - publish-crates gate CuNIverse or ceedot-rock
- a57c89a betterment(cuni): x57 pass 17 - build-release-assets.sh host-only / GHA SoT note
- d665285 betterment(cuni): x57 pass 16 - PACKAGING dedupe aarch64 row + Windows matrix
- 6cf60a7 betterment(cuni): x57 pass 15 - CHANGELOG Unreleased Windows release matrix honesty
- 7a07708 betterment(cuni): x57 pass 14 - README brew/binstall prefer CuNIverse + Windows asset honesty
- 371b8f7 betterment(cuni): x57 pass 13 - homebrew README prebuilt tarball honesty
- 8c8d6b9 betterment(cuni): x57 pass 12 - unify Formula copies to homebrew/ SoT
- f52dbd0 betterment(cuni): x57 pass - update BETTERMENT-57 WHOLE pass table
- f397450 betterment(cuni): x57 pass - STUDIO_COST always-on honesty; README money seats + Windows install
- 2ec3e02 betterment(cuni): x57 pass - protocol seats sync + install tag honesty v0.10.0
- b7aa283 betterment(cuni): x57 pass - repair mojibake; ABOUT 0.10.0 + 0.05/check
- 033af76 betterment(cuni): x57 passes - help/exits, Studio health+version, install tags, SECURITY/PERF

## Lab x22 per-pass commits (branch betterment/x22-lab)

- 1fd664e7 betterment(x22): seal pointer BETTERMENT-22.md -> lab-ledger
- 226076c2 betterment(x22): seal - BETTERMENT-LAB-22.md
- 9cea287b betterment(x22): pass 22 - SECURITY supported-versions + PERF stamp
- c0731c04 betterment(x22): pass 21 - licensing Embed $990 + pricing-data sync
- 2111422c betterment(x22): pass 20 - ledger suite/warrant + STATUS PSI-first
- 7461701e betterment(x22): pass 18 - GitDepot CTAs + catalog SKUs
- c8843a7c betterment(x22): pass 17 - free-window once per address
- ad4672b8 betterment(x22): pass 19 - PSI-first skills + psi SKILL
- 799d3203 betterment(x22): pass 16 - wiki/psi PERsiST on sale
- 0b96960f betterment(x22): pass 15 - wiki/pcc once per address lifetime
- 8dc2875e betterment(x22): pass 14 - llms.txt mojibake ASCII placeholders
- b3614a46 betterment(x22): pass 13 - chrome.js on persist and hq
- 30f2e683 betterment(x22): pass 12 - agents.txt pilot claim step
- 9c7e64d8 betterment(x22): pass 11 - allow /pay in robots.txt
- 12ab59fa betterment(x22): pass 8 - TeachAid agent/skill suspended residual
- 1383e582 betterment(x22): pass 10 - ledger PSI/Lab Pass raised book
- 7454ae15 betterment(x22): pass 9 - slid-llm corpus raised book
- bd9b5751 betterment(x22): pass 7 - Lab Pass $899 in skill + package.json
- 1508565a betterment(x22): pass 6 - pps/index once per address
- ef1add2e betterment(x22): pass 5 - warrant year SKU warrant-addon-year
- 6591762e betterment(x22): pass 4 - buy.js PERsiST on sale
- c8c2845f betterment(x22): pass 3 - products PSI host /persist
- a7df7603 betterment(x22): pass 2 - products TeachAid suspended
- eddafade betterment(x22): pass 1 - products PSI card allotment
- 3a7fc91f feat(site): meter-token chrome + ArN token packs (#173)
- b9c42cfe Merge pull request #170 from Slid-Phi-Labs/betterment/x12-discovery-lab
- 485c5e20 betterment(discovery): x6 GEO/SEO/DEO/NEO lab half (BETTERMENT-DISCOVERY-12)
- 3093ec65 Merge pull request #169 from Slid-Phi-Labs/betterment/x10-site-098
- e4ba13e6 betterment(site): x10 ArN 0.9.8 engines honesty + visible fixes
- b3b15b8e Merge pull request #168 from Slid-Phi-Labs/betterment/x10-lab-098
- 113721e8 betterment(lab-098): align site tests with PSI/Lab Pass SoT prices
- 513d1367 betterment(lab-098): Pass 10 seal BETTERMENT-LAB-10-098 journal
- 16eb9ff4 betterment(lab-098): Pass 9 price-sweep/suite tests + pricing-data mirror
- def3b0e8 betterment(lab-098): Pass 8 Lab Pass \ human/agent money surfaces
- 7602af66 betterment(lab-098): Pass 7 ArN 0.9.7-os + 0.9.8 engines in discovery
- 0aa1e8b5 betterment(lab-098): Pass 6 agents.txt + llms-full PERsiST/SKU honesty
- b9f8e6e6 betterment(lab-098): Pass 5 api/agent.js catalog + suite_pricing honesty
- e8c2badf betterment(lab-098): Pass 4 payments-rails PSI/Lab Pass/suite cents
- 3aa6431d betterment(lab-098): Pass 3 buy.js FALLBACK cents to raised sheet
- 19eae9e0 betterment(lab-098): Pass 2 suite meter 25c (suite-pricing + spl-pay-per-suite)
- b5a29fb5 betterment(lab-098): Pass 1 heal pricing.json SoT (PSI/Lab Pass/suite/PERsiST)
- 02c7d520 gid: known-gaps feed for small walk fixes in betterment loop (#154)
- 75af2cfc site: close first-visit walk gaps; GID site x5 at 100 (#149)
- 4de88204 slid-llm: lab LLM package, QLoRA path, GID 100 x11 (#148)
- a8c52b97 Merge pull request #136 from Slid-Phi-Labs/muse/top100-attack
- 1099245e Muse betterment: lab-db + site to GID 100.
- 91606972 Muse unfinished betterment: AgentHQ into GID at 100 + focus suite fix.
- a6bce672 Merge pull request #124 from Slid-Phi-Labs/gid-betterment-2026-11-25
- e0501a07 GID betterment: close cuni/cuni-api gaps, lab-wide safe fixes, 21/21 at 100

## slid-llm x34 commits (branch betterment/x34-slid-llm)

- 0e4c314f betterment(slid-llm): x34 seal to 0.2.3 - packs/Rider/Warrant/CuNi/claim
- 0440b5d8 betterment(slid-llm): x37 price honesty + ArN/PSI engine framing (0.2.1) (#177)
- 3a7fc91f feat(site): meter-token chrome + ArN token packs (#173)
- b9c42cfe Merge pull request #170 from Slid-Phi-Labs/betterment/x12-discovery-lab
- 485c5e20 betterment(discovery): x6 GEO/SEO/DEO/NEO lab half (BETTERMENT-DISCOVERY-12)
- 3093ec65 Merge pull request #169 from Slid-Phi-Labs/betterment/x10-site-098
- e4ba13e6 betterment(site): x10 ArN 0.9.8 engines honesty + visible fixes
- b3b15b8e Merge pull request #168 from Slid-Phi-Labs/betterment/x10-lab-098
- 113721e8 betterment(lab-098): align site tests with PSI/Lab Pass SoT prices
- 513d1367 betterment(lab-098): Pass 10 seal BETTERMENT-LAB-10-098 journal
- 16eb9ff4 betterment(lab-098): Pass 9 price-sweep/suite tests + pricing-data mirror
- def3b0e8 betterment(lab-098): Pass 8 Lab Pass \ human/agent money surfaces
- 7602af66 betterment(lab-098): Pass 7 ArN 0.9.7-os + 0.9.8 engines in discovery
- 0aa1e8b5 betterment(lab-098): Pass 6 agents.txt + llms-full PERsiST/SKU honesty
- b9f8e6e6 betterment(lab-098): Pass 5 api/agent.js catalog + suite_pricing honesty
- e8c2badf betterment(lab-098): Pass 4 payments-rails PSI/Lab Pass/suite cents
- 3aa6431d betterment(lab-098): Pass 3 buy.js FALLBACK cents to raised sheet
- 19eae9e0 betterment(lab-098): Pass 2 suite meter 25c (suite-pricing + spl-pay-per-suite)
- b5a29fb5 betterment(lab-098): Pass 1 heal pricing.json SoT (PSI/Lab Pass/suite/PERsiST)
- 02c7d520 gid: known-gaps feed for small walk fixes in betterment loop (#154)
- 75af2cfc site: close first-visit walk gaps; GID site x5 at 100 (#149)
- 4de88204 slid-llm: lab LLM package, QLoRA path, GID 100 x11 (#148)
- a8c52b97 Merge pull request #136 from Slid-Phi-Labs/muse/top100-attack
- 1099245e Muse betterment: lab-db + site to GID 100.
- 91606972 Muse unfinished betterment: AgentHQ into GID at 100 + focus suite fix.
- a6bce672 Merge pull request #124 from Slid-Phi-Labs/gid-betterment-2026-11-25
- e0501a07 GID betterment: close cuni/cuni-api gaps, lab-wide safe fixes, 21/21 at 100

## slid-llm tokens-first branch (branch betterment/slid-llm-tokens-first)

- d4575c70 fix(slid-llm): 0.2.2 tokens-first - peg ASCII, tests green
- fddf395d fix(slid-llm): 0.2.2 tokens-first pricing (1 ARN ≡ .01)
- 0440b5d8 betterment(slid-llm): x37 price honesty + ArN/PSI engine framing (0.2.1) (#177)
- 43778eaa fix(site): last-pass price honesty - all surfaces match locked book (#175)
- 79e99e6d feat(site): claim SPL-ArN-pilot2026 $20 tokens on /claim and /pay (#174)
- 3a7fc91f feat(site): meter-token chrome + ArN token packs (#173)
- 00d8634b Merge pull request #172 from Slid-Phi-Labs/fix/hq-tower-push
- e1852583 feat(hq): control tower + governed-dispatch + ACN schemas
- 72e6a14e Merge pull request #171 from Slid-Phi-Labs/fix/remaining-push
- 49503365 fix: slid-llm PSI $79/$790 prompt + ArN 0.9.8 discovery honesty
- 5ecf8bd8 fix(slid-llm): bake PSI Meter $79/$790 into system prompt
- b9c42cfe Merge pull request #170 from Slid-Phi-Labs/betterment/x12-discovery-lab
- da3efc0a chore: retrigger CI for discovery x12 PR
- 485c5e20 betterment(discovery): x6 GEO/SEO/DEO/NEO lab half (BETTERMENT-DISCOVERY-12)
- 3093ec65 Merge pull request #169 from Slid-Phi-Labs/betterment/x10-site-098
- e4ba13e6 betterment(site): x10 ArN 0.9.8 engines honesty + visible fixes
- b3b15b8e Merge pull request #168 from Slid-Phi-Labs/betterment/x10-lab-098
- 113721e8 betterment(lab-098): align site tests with PSI/Lab Pass SoT prices
- 513d1367 betterment(lab-098): Pass 10 seal BETTERMENT-LAB-10-098 journal
- 16eb9ff4 betterment(lab-098): Pass 9 price-sweep/suite tests + pricing-data mirror
- def3b0e8 betterment(lab-098): Pass 8 Lab Pass \ human/agent money surfaces
- 7602af66 betterment(lab-098): Pass 7 ArN 0.9.7-os + 0.9.8 engines in discovery
- 0aa1e8b5 betterment(lab-098): Pass 6 agents.txt + llms-full PERsiST/SKU honesty
- b9f8e6e6 betterment(lab-098): Pass 5 api/agent.js catalog + suite_pricing honesty
- e8c2badf betterment(lab-098): Pass 4 payments-rails PSI/Lab Pass/suite cents
- 3aa6431d betterment(lab-098): Pass 3 buy.js FALLBACK cents to raised sheet
- 19eae9e0 betterment(lab-098): Pass 2 suite meter 25c (suite-pricing + spl-pay-per-suite)
- b5a29fb5 betterment(lab-098): Pass 1 heal pricing.json SoT (PSI/Lab Pass/suite/PERsiST)
- 9bcfd7e8 Point ArN/ArP human CTAs at the live OS UI (spl-arn.fly.dev). (#165)
- 4bec0386 docs(site): elevate ArN OS in SEO/GEO/LLM discovery and Rider page (#164)
- f50d972c Merge pull request #163 from Slid-Phi-Labs/fix/cuni-plans-state-truth
- d56d8146 fix(pricing): replace retired CuNi plan prices with live catalog truth
- 6887af26 Merge pull request #162 from Slid-Phi-Labs/fix/ci-health-checkout
- fdbbb6d3 fix(ci): checkout before gh in ci-health; group CodeQL dependabot bumps
- df75bbb1 Merge pull request #155 from Slid-Phi-Labs/muse/homepage-framing-cleanup
- 3d74502e Allowlist server.mjs-routed /acn + /gitdepot in sitemap link test
- ea631b1a Add Conductor to the carousel + /conductor page; point GitDepot card at /gitdepot
- 02c7d520 gid: known-gaps feed for small walk fixes in betterment loop (#154)
- d9939394 Merge pull request #153 from Slid-Phi-Labs/muse/homepage-framing-cleanup
- 8f33ece5 Cut remaining not-on-sale lines from homepage and welcome heroes
- 3a4f2476 Merge pull request #152 from Slid-Phi-Labs/muse/homepage-tagline-fix
- 75957d17 Homepage lead is Tools that check, not PSI-first slogan
- d2322962 Merge pull request #151 from Slid-Phi-Labs/muse/merge-diligence-to-main
- f2c66216 Merge remote-tracking branch 'origin/main'
- a0636dd4 Merge remote-tracking branch 'origin/muse/diligence-2026-11'
- e7397933 site: close re-walk gaps; GID site x5 at 100 (#150)
- ecd9ddb0 CuNi check $0.05 canonical; products page rebuilt PSI-first
- 75af2cfc site: close first-visit walk gaps; GID site x5 at 100 (#149)
- 4de88204 slid-llm: lab LLM package, QLoRA path, GID 100 x11 (#148)
- 0fcfd5be discovery: align agents/platform/api lead with PSI, then Rider (#147)
- ea689781 discovery: lead homepage and llms.txt with PSI, then Rider (#146)
- 12109cf1 Merge pull request #145 from Slid-Phi-Labs/muse/cuni-100
- 02512a61 gid: STANDINGS mean 100.0 - all 49 products at 100
- 700f1916 gid: CuNi arms to 100 via WSL cargo EXEC fallback.
- 86b1b2cc Merge pull request #144 from Slid-Phi-Labs/muse/arp-arn-brand
- 9de80b60 brand: ArP + ArN (protocol + network; drop AcP/ACN labels)
- d0d59845 Merge pull request #143 from Slid-Phi-Labs/muse/gid-96-tonight
- cc80937a gid: register all programs; ArN/AcP branding; every score >=96.
- a2aa992e Merge pull request #142 from Slid-Phi-Labs/muse/lanes-board
- 09cb05a2 lab-dashboard: co-op lanes board for Muse<->Grok tandem.
- d959bf07 Merge pull request #141 from Slid-Phi-Labs/muse/mcp-all-products
- 4c3c2dab mcp: add callable doors for every lab product (v1.23).
- 3897ad33 Merge pull request #140 from Slid-Phi-Labs/muse/top100-attack
- 9d8c51db Muse: fix live /pps path  serve pps/index.html at 1GB lifetime then $0.05/GB.
- a8c52b97 Merge pull request #136 from Slid-Phi-Labs/muse/top100-attack
- 2dbb6b80 Muse: seo.test pps Offer prices match suite ($0.05 + Pro $25).
- 1caccd13 Muse: suite free edge -> 1 GB lifetime (match PCC); TOP100 leftovers live-ready.
- fc848c3c docs: pricing hygiene (0.025 overage), MCP listings hand-edits, version-claim bumps; add Nov 20 Slidphiclepedia notes
- 89c396dc muse(top100): close #58 #59 #30 #17 #29 - Quikgater keep, Tollkeeper one-liner, PSI/PERsiST glossary, SLIDPHILABS_ROOT fail-closed, AGPL-offer truth
- 8e690314 muse(top100): close #3 #36 #48 #50 #51 - doctor transcript, Warrant/Chamber/TNSSRC/pulsar price honesty
- bc307a45 muse(top100): close #26 #39 #57 - surprise log, Rider prices, TeachAid suspended
- 3960aab3 Muse TOP100 #44+#45+#65: x402 Base smoke green, no_key 503 evidenced, contact corey@ consistent
- 340f1910 Muse TOP100 #8: suite free-edge canonical 6.9GB/3h
- 9970e613 Muse TOP100 #16+#18: Win interlink doctor 9/9 transcript; SELL-KIT scars>RAG example mirrored in ledger (psi local patch unpushed).
- a6fdc66e GID integrity follow-through: regex-literal corpus stripping, self-file exclusion (tandem), seo corpus via RegExp + issue refs, demo gitignore, ledger eve notes
- d76310c7 Muse: GID marker-scan honesty - site+slid-phi hold 100.
- 9cea3ecf Muse TOP100 #73+#12: slid-phi GID 100 (G-TODO token-split); psi-meter cs_live Checkout verified.
- 072d2067 Muse TOP100 #6: PCC year conflict resolved to pcc-pro-year $250 (ledger).
- a849a648 GID depths run: 8 new products to shippable, board 31/31 green
- dbda1b7a Merge pull request #133 from Slid-Phi-Labs/muse/conductor-repro-hn-sync
- b1a2e2f3 ci: add json pointer so required test check runs on PR #133
- ebea15ba Muse unfinished: Conductor repro notes + HN draft price sync pointer.
- 5ef63aef Merge pull request #132 from Slid-Phi-Labs/muse/lab-db-site-100
- 1099245e Muse betterment: lab-db + site to GID 100.
- dc57cedf Merge pull request #131 from Slid-Phi-Labs/muse/unfinished-agenthq-gid
- 91606972 Muse unfinished betterment: AgentHQ into GID at 100 + focus suite fix.
- 4db40f49 Merge pull request #130 from Slid-Phi-Labs/polish/agenthq-activate-discovery
- 90a5d77d AgentHQ: index activate runbook in sitemap + llms.txt.
- 6030c06b Site: ship AGENTHQ-ACTIVATE.md in Fly image (dockerignore allowlist). (#129)
- 6c2469c9 Merge pull request #128 from Slid-Phi-Labs/docs/agenthq-activate-e2e

## ArN keys-x14 branch tip (branch betterment/keys-x14)

- fab930a feat(keys): betterment x14 key mgmt + hybrid-required PQ issue
- 96b7400 feat(pq): lab hybrid Ed25519+ML-DSA-65 (classical still accepted)
- 79b5a43 Merge pull request #2 from Slid-Phi-Labs/betterment/arn-bench-thrift-10
- 3b0e932 feat(arn): thrift hygiene 10 levers + honesty/peak bench
- 3a4904c feat(os): SPL-ArN-pilot2026 $20 trial tokens on signup + Pay
- 6b6d81c chore: ignore local images/ screenshot dumps
- 2ce19f3 betterment x12: seal SHA + push URL in discovery journal
- dfc7746 betterment x12: ArN discovery honesty for 0.9.8-os (GEO/SEO/DEO)
- 931a99d betterment x10 UI: Engines inspector strip for 0.9.8 Warrant/Toll/Memory/HQ
- 23f1be4 feat(arn): Warrant, Tollkeeper, PERsiST, AgentHQ engines (0.9.8-os)
- 4b4725d feat(arn): Interlink engine + workspace BYO LLM (0.9.7-os)
- 9cdf451 betterment x27: ArN UI + discovery 0.9.6 honesty (#1)
- 6a5d77a feat(arn): desk-ready path + sticky thrift loop (0.9.6-os)
- 6e2a83c feat(arn): PSI cost-basis thrift meter (0.9.5-os)
- b1b1d61 feat(arn): slid-llm gateway + Ledger IDE theme (0.9.4-os)
- 8d1ed74 fix(arn): workspace tokens expose meter_unlimited; empty-state copy in IDE shell
- 433f1d1 ui(arn): Kiro-inspired IDE shell redesign (0.9.3-os)
- f00cd62 feat(arn): admin meter grant + meter_unlimited (0.9.2-os)
- b7bc248 fix(arn): expose token balance on GET /api/me and GET /api/tokens/balance
- a242e2a fix(arn): token economics durable + idempotent credits (0.9.1-os)
- aea7cbc docs(arn): restore full BETTERMENT-40 pass journal
- 54187b9 docs(arn): seal BETTERMENT-40.md - x40 security/UX/docs/tests
- bda1f42 test(arn): betterment x40 control-plane regressions + token register workspace
- 7d32e94 fix(arn): betterment x40 deploy honesty - Dockerfile os default, dockerignore, fly mirror gated
- b9594f3 fix(arn): betterment x40 P0 security - snapshot ACL, outbox tenancy, gateway refund, sha match, register workspace
- 1cfe6ef fix(arn): betterment x40 stranger UX UI passes
- d6a048a docs(arn): betterment x40 passes 09-21 discovery honesty
- 55b254f chore(arn): betterment/x40 harness init + OS bench
- f01516d feat(arn): 0.9.0-os control plane - gateway, HITL, durable store, hub proxy
- 8b8b2a1 feat(arn): 0.8.0-os Ops - absorb Conductor + GitDepot into the OS
- 6268de6 fix(arn): 0.7.1-os stranger UX - ensure ops without bootstrap
- 2209a67 fix(arn): allowlist discovery markdown in Docker context
- 925143a docs(arn): finest agent discovery - AGENTS.md, llms, README, Fly serve
- df27c73 fix(arn): advertise AG-UI live as opt-in (live_default false)
- 1b61c0a feat(arn): 0.7.0-os close open - OAuth, live AG-UI, SSO, USDC bond
- 1e66829 feat(arn): ship 0.6.0-os protocols, hardening, and Outcome Bond
- 8e116ba feat(arn): ship governed agent platform and product OS
- cbccb58 ArN wired instance: Cuni protocol (37 actions) + offline evidence pack

## ArN harden-layers branch tip (branch betterment/harden-layers)

- 350f0ad harden: SSRF/path guards, webhook remote fail-closed, auth rate limit, firewall deny-unknown
- 79b5a43 Merge pull request #2 from Slid-Phi-Labs/betterment/arn-bench-thrift-10
- 3b0e932 feat(arn): thrift hygiene 10 levers + honesty/peak bench
- 3a4904c feat(os): SPL-ArN-pilot2026 $20 trial tokens on signup + Pay
- 6b6d81c chore: ignore local images/ screenshot dumps
- 2ce19f3 betterment x12: seal SHA + push URL in discovery journal
- dfc7746 betterment x12: ArN discovery honesty for 0.9.8-os (GEO/SEO/DEO)
- 931a99d betterment x10 UI: Engines inspector strip for 0.9.8 Warrant/Toll/Memory/HQ
- 23f1be4 feat(arn): Warrant, Tollkeeper, PERsiST, AgentHQ engines (0.9.8-os)
- 4b4725d feat(arn): Interlink engine + workspace BYO LLM (0.9.7-os)
- 9cdf451 betterment x27: ArN UI + discovery 0.9.6 honesty (#1)
- 6a5d77a feat(arn): desk-ready path + sticky thrift loop (0.9.6-os)
- 6e2a83c feat(arn): PSI cost-basis thrift meter (0.9.5-os)
- b1b1d61 feat(arn): slid-llm gateway + Ledger IDE theme (0.9.4-os)
- 8d1ed74 fix(arn): workspace tokens expose meter_unlimited; empty-state copy in IDE shell
- 433f1d1 ui(arn): Kiro-inspired IDE shell redesign (0.9.3-os)
- f00cd62 feat(arn): admin meter grant + meter_unlimited (0.9.2-os)
- b7bc248 fix(arn): expose token balance on GET /api/me and GET /api/tokens/balance
- a242e2a fix(arn): token economics durable + idempotent credits (0.9.1-os)
- aea7cbc docs(arn): restore full BETTERMENT-40 pass journal
- 54187b9 docs(arn): seal BETTERMENT-40.md - x40 security/UX/docs/tests
- bda1f42 test(arn): betterment x40 control-plane regressions + token register workspace
- 7d32e94 fix(arn): betterment x40 deploy honesty - Dockerfile os default, dockerignore, fly mirror gated
- b9594f3 fix(arn): betterment x40 P0 security - snapshot ACL, outbox tenancy, gateway refund, sha match, register workspace
- 1cfe6ef fix(arn): betterment x40 stranger UX UI passes
- d6a048a docs(arn): betterment x40 passes 09-21 discovery honesty
- 55b254f chore(arn): betterment/x40 harness init + OS bench
- f01516d feat(arn): 0.9.0-os control plane - gateway, HITL, durable store, hub proxy
- 8b8b2a1 feat(arn): 0.8.0-os Ops - absorb Conductor + GitDepot into the OS
- 6268de6 fix(arn): 0.7.1-os stranger UX - ensure ops without bootstrap
- 2209a67 fix(arn): allowlist discovery markdown in Docker context
- 925143a docs(arn): finest agent discovery - AGENTS.md, llms, README, Fly serve
- df27c73 fix(arn): advertise AG-UI live as opt-in (live_default false)
- 1b61c0a feat(arn): 0.7.0-os close open - OAuth, live AG-UI, SSO, USDC bond
- 1e66829 feat(arn): ship 0.6.0-os protocols, hardening, and Outcome Bond
- 8e116ba feat(arn): ship governed agent platform and product OS
- cbccb58 ArN wired instance: Cuni protocol (37 actions) + offline evidence pack

## ArN pq-hybrid-lab branch tip (branch betterment/pq-hybrid-lab)

- 96b7400 feat(pq): lab hybrid Ed25519+ML-DSA-65 (classical still accepted)
- 79b5a43 Merge pull request #2 from Slid-Phi-Labs/betterment/arn-bench-thrift-10
- 3b0e932 feat(arn): thrift hygiene 10 levers + honesty/peak bench
- 3a4904c feat(os): SPL-ArN-pilot2026 $20 trial tokens on signup + Pay
- 6b6d81c chore: ignore local images/ screenshot dumps
- 2ce19f3 betterment x12: seal SHA + push URL in discovery journal
- dfc7746 betterment x12: ArN discovery honesty for 0.9.8-os (GEO/SEO/DEO)
- 931a99d betterment x10 UI: Engines inspector strip for 0.9.8 Warrant/Toll/Memory/HQ
- 23f1be4 feat(arn): Warrant, Tollkeeper, PERsiST, AgentHQ engines (0.9.8-os)
- 4b4725d feat(arn): Interlink engine + workspace BYO LLM (0.9.7-os)
- 9cdf451 betterment x27: ArN UI + discovery 0.9.6 honesty (#1)
- 6a5d77a feat(arn): desk-ready path + sticky thrift loop (0.9.6-os)
- 6e2a83c feat(arn): PSI cost-basis thrift meter (0.9.5-os)
- b1b1d61 feat(arn): slid-llm gateway + Ledger IDE theme (0.9.4-os)
- 8d1ed74 fix(arn): workspace tokens expose meter_unlimited; empty-state copy in IDE shell
- 433f1d1 ui(arn): Kiro-inspired IDE shell redesign (0.9.3-os)
- f00cd62 feat(arn): admin meter grant + meter_unlimited (0.9.2-os)
- b7bc248 fix(arn): expose token balance on GET /api/me and GET /api/tokens/balance
- a242e2a fix(arn): token economics durable + idempotent credits (0.9.1-os)
- aea7cbc docs(arn): restore full BETTERMENT-40 pass journal
- 54187b9 docs(arn): seal BETTERMENT-40.md - x40 security/UX/docs/tests
- bda1f42 test(arn): betterment x40 control-plane regressions + token register workspace
- 7d32e94 fix(arn): betterment x40 deploy honesty - Dockerfile os default, dockerignore, fly mirror gated
- b9594f3 fix(arn): betterment x40 P0 security - snapshot ACL, outbox tenancy, gateway refund, sha match, register workspace
- 1cfe6ef fix(arn): betterment x40 stranger UX UI passes
- d6a048a docs(arn): betterment x40 passes 09-21 discovery honesty
- 55b254f chore(arn): betterment/x40 harness init + OS bench
- f01516d feat(arn): 0.9.0-os control plane - gateway, HITL, durable store, hub proxy
- 8b8b2a1 feat(arn): 0.8.0-os Ops - absorb Conductor + GitDepot into the OS
- 6268de6 fix(arn): 0.7.1-os stranger UX - ensure ops without bootstrap
- 2209a67 fix(arn): allowlist discovery markdown in Docker context
- 925143a docs(arn): finest agent discovery - AGENTS.md, llms, README, Fly serve
- df27c73 fix(arn): advertise AG-UI live as opt-in (live_default false)
- 1b61c0a feat(arn): 0.7.0-os close open - OAuth, live AG-UI, SSO, USDC bond
- 1e66829 feat(arn): ship 0.6.0-os protocols, hardening, and Outcome Bond
- 8e116ba feat(arn): ship governed agent platform and product OS
- cbccb58 ArN wired instance: Cuni protocol (37 actions) + offline evidence pack

## ArN control-catalog branch tip (branch betterment/control-catalog)

- d56ee0a feat(one-key): Ring capability tree - graft before act
- 0cf54b3 feat(controls): incorporate catalog gaps into ArN OS
- fab930a feat(keys): betterment x14 key mgmt + hybrid-required PQ issue
- 96b7400 feat(pq): lab hybrid Ed25519+ML-DSA-65 (classical still accepted)
- 79b5a43 Merge pull request #2 from Slid-Phi-Labs/betterment/arn-bench-thrift-10
- 3b0e932 feat(arn): thrift hygiene 10 levers + honesty/peak bench
- 3a4904c feat(os): SPL-ArN-pilot2026 $20 trial tokens on signup + Pay
- 6b6d81c chore: ignore local images/ screenshot dumps
- 2ce19f3 betterment x12: seal SHA + push URL in discovery journal
- dfc7746 betterment x12: ArN discovery honesty for 0.9.8-os (GEO/SEO/DEO)
- 931a99d betterment x10 UI: Engines inspector strip for 0.9.8 Warrant/Toll/Memory/HQ
- 23f1be4 feat(arn): Warrant, Tollkeeper, PERsiST, AgentHQ engines (0.9.8-os)
- 4b4725d feat(arn): Interlink engine + workspace BYO LLM (0.9.7-os)
- 9cdf451 betterment x27: ArN UI + discovery 0.9.6 honesty (#1)
- 6a5d77a feat(arn): desk-ready path + sticky thrift loop (0.9.6-os)
- 6e2a83c feat(arn): PSI cost-basis thrift meter (0.9.5-os)
- b1b1d61 feat(arn): slid-llm gateway + Ledger IDE theme (0.9.4-os)
- 8d1ed74 fix(arn): workspace tokens expose meter_unlimited; empty-state copy in IDE shell
- 433f1d1 ui(arn): Kiro-inspired IDE shell redesign (0.9.3-os)
- f00cd62 feat(arn): admin meter grant + meter_unlimited (0.9.2-os)
- b7bc248 fix(arn): expose token balance on GET /api/me and GET /api/tokens/balance
- a242e2a fix(arn): token economics durable + idempotent credits (0.9.1-os)
- aea7cbc docs(arn): restore full BETTERMENT-40 pass journal
- 54187b9 docs(arn): seal BETTERMENT-40.md - x40 security/UX/docs/tests
- bda1f42 test(arn): betterment x40 control-plane regressions + token register workspace
- 7d32e94 fix(arn): betterment x40 deploy honesty - Dockerfile os default, dockerignore, fly mirror gated
- b9594f3 fix(arn): betterment x40 P0 security - snapshot ACL, outbox tenancy, gateway refund, sha match, register workspace
- 1cfe6ef fix(arn): betterment x40 stranger UX UI passes
- d6a048a docs(arn): betterment x40 passes 09-21 discovery honesty
- 55b254f chore(arn): betterment/x40 harness init + OS bench
- f01516d feat(arn): 0.9.0-os control plane - gateway, HITL, durable store, hub proxy
- 8b8b2a1 feat(arn): 0.8.0-os Ops - absorb Conductor + GitDepot into the OS
- 6268de6 fix(arn): 0.7.1-os stranger UX - ensure ops without bootstrap
- 2209a67 fix(arn): allowlist discovery markdown in Docker context
- 925143a docs(arn): finest agent discovery - AGENTS.md, llms, README, Fly serve
- df27c73 fix(arn): advertise AG-UI live as opt-in (live_default false)
- 1b61c0a feat(arn): 0.7.0-os close open - OAuth, live AG-UI, SSO, USDC bond
- 1e66829 feat(arn): ship 0.6.0-os protocols, hardening, and Outcome Bond
- 8e116ba feat(arn): ship governed agent platform and product OS
- cbccb58 ArN wired instance: Cuni protocol (37 actions) + offline evidence pack

## python-semver 10x loop branch

- 4de7f1a pass 20/20: gate fixes and round-2 report
- f6d5ac8 pass 19/20: Version.parse_many with dedupe and skip_invalid
- 0b2d971 pass 18/20: lazy deprecated CLI aliases, no argparse on import
- 436c69c pass 17/20: invariant test suite (ordering, hash, roundtrips)
- e421e3b pass 16/20: hoist CLI bump dispatch table
- 06c98d6 pass 15/20: precompute deprecation warnings, drop inspect per call
- 6c64951 pass 14/20: slot-direct accessors and int getitem fast path
- 2bd96ee pass 13/20: dispatch-free rich comparisons and match
- adbebd8 pass 12/20 redo: indexed regex groups, drop slower split parser
- c7fd1c1 pass 12/20: split-based strict parse fast path
- eb1185c pass 11/20: regex-free next_version prerelease handling
- 5f8eb4c docs: 10x loop report
- 64af190 gates: fix mypy errors and new ruff findings from the loop
- 288dd40 pass 10/10: copy protocol for immutable Version, changelog fragment
- 2da7d76 pass 9/10: replace() fast path and explicit next_version dispatch
- b8e622f pass 8/10: make Version picklable on all protocols
- ede90da pass 7/10: validated internal construction for bump/finalize/parse
- c7e20ee pass 6/10: regex-only is_valid and hoisted match table
- 46bdbe7 pass 5/10: cache hash and string form in lazy slots
- 3b23ffd pass 4/10: cache comparator type tuples, fast Version-vs-Version path
- dc10554 pass 3/10: slot-direct compare and lazy prerelease keys
- 085ce12 pass 2/10: positional parse() construction on the fast path
- 523ab15 pass 1/10: fast-path Version construction for plain int/str inputs
- 5e3598e fix: build tox documentation with system make (#490)
- eb9a80b Refresh contributor test commands for supported Python environments (#525)
- 4766e5e Bump version 3.1.2 -> 3.2.0 (#524)
- 708527e Update filelock to 4.1.0 due to security issues (#523)
- 5b3305f Fix #521: Raise MAX_LENGTH to 255 (#522)
- 14091f7 Bump version 3.1.2 -> 3.1.3 (#519)
- fbf1e8f Merge commit from fork

## mem0 loop branch

- 930f2cb Remove loop harness artifacts from submission branch
- 07ff579 Trim betterment-loop artifacts for upstream submission
- 7081a17 style: format loop-added code
- 37dad10 test: invariant coverage for hybrid scoring helpers
- 8266be9 perf+fix: capped BM25 term count; close() tolerates partial construction
- bf309ba perf(memory): precompiled patterns and fast paths in output helpers
- 333a2b6 perf(storage): lookup indexes and batched message inserts
- 4f5249a test(memory): correct sanitize expectation for unmapped space
- ba010f9 perf(memory): single-pass translate in sanitize_relationship_for_cypher
- 0c15151 perf(memory): list-join in parse_messages
- 7f14ffc perf(scoring): partial selection for small top_k in score_and_rank
- 671a550 fix(scoring): numerically stable sigmoid in normalize_bm25
- cae3d8c fix(examples): clear zod CVE-2023-54404 from three example manifests (#8067)
- b151adc fix(security): resolve 46 Vanta HIGH/MEDIUM Dependabot alerts (zod, next, vitest, mem0ai, brace-expansion) (#8065)
- a330119 fix(security): resolve 5 Vanta LOW Dependabot vulnerabilities (#8004)
- 8096993 Update README.md (#7996)
- f93aba4 fix(security): resolve 22 Vanta HIGH/CRITICAL Dependabot alerts (mongoose, nltk) (#7985)
- fff8a64 fix(llms): treat bare gpt-5-* and gpt-6* as reasoning models (#7939)
- f1791da fix(security): upgrade @azure/msal-node to 7.x via @azure/identity 4.14.1 (CVE-2026-109461) (#7850)
- d16b8df fix(security): resolve 9 Vanta HIGH Dependabot vulnerabilities (#7849)
- ed1f10f fix(security): resolve 5 Vanta CRITICAL Dependabot vulnerabilities (#7825)
- 753496c fix(memory): never re-create a deleted memory when update races delete (#7787)
- d2b8432 fix(ts): never re-create a deleted memory when update races delete (#7788)
- 26cdefb docs(platform): add the pricing FAQ page (#7711)
- 2c81af3 docs(platform): rewrite the BYOK page as a feature guide (#7661)
- 0724291 Add OSS Halloween Happy Hour banner to README (#7637)
- d26ba5e fix(client): reject empty entity IDs and filters in add and delete_all (#7581)
- b7ad69a docs(skills): refresh mem0 skills against SDK 2.2.1 / TS 3.3.1 (#7548)
- d62ce07 fix(vector-store): stop writing service account private key to DEBUG logs in GoogleMatchingEngine (#7506)
- 0516f19 fix(ts-oss): stop add() from mutating the caller's filters object (#6797)
