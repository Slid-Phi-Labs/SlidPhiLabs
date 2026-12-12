# Lab full status report - 2026-11-27 ~07:15 EST (12:15 UTC)

Scope: SlidPhiLabs repo (49 GID-tracked products), psi interlink/persist,
open PRs/issues, uncommitted work. All scores verified this turn by a
fresh `gid.py --passes 2` run (converged pass 1, all deltas 0) plus the
repo's own gates.

## 1. Board: 49/49 shippable, 49/49 at 100, zero open gaps

| Product | Score | Window start | What closed the gap (driver) |
|---|---|---|---|
| spl-pay-per-suite | 100 | 85 | invalid-input negative test + lockfile (me); env-gated prove test rewritten gate-first (tandem) |
| spl-model-pay | 100 | 100 (dip 95 mid-window) | lockfile + CHANGELOG (me) |
| phi-rest | 100 | 100 (dip 85) | Executed cloak/open Usage + CHANGELOG + lockfile (me); new entry surface (tandem) |
| spl-lab-calls | 100 | 60 | Verified endpoint example, CHANGELOG, stdlib requirements pin (me) |
| trugame-v0.4 | 100 | 50 | ECS mismatch negative test, verified Usage, CHANGELOG, requirements (me) |
| persisted-registry | 100 | 80 | Shared api/lib README with executed examples + site lockfile (me) |
| usage-meter | 100 | 70 | Same shared-docs fix (me) |
| cuni | 100 | 50 | Verified Usage, CHANGELOG, declared surface, lockfile (me) |
| cuni-parse | 100 | 70 | Real Usage + CHANGELOG (me); toolchain channel fix + WSL cargo EXEC fallback (tandem) |
| cuni-api | 100 | 60 | Entry module + surface + NEG test + docs + lock (me) |
| cuni-calls | 100 | 90 | Shared api/lib docs fix (me) |
| exact-odds | 100 | 100 | Held throughout; never opened a gap |
| cuni-check/translate/ingest/audit/money/time/chain/ship/parity (9 arms) | 100 each | 70-80 | WSL cargo EXEC fallback runs the real Rust suites green (tandem infra; independently re-ran one arm green myself) |
| psi-persist | 100 | 30 | stdlib requirements pin + docs (me); earlier gaps were lockfile/docs |
| psi-interlink | 100 | 65 | Pinned cryptography==50.0.2 + docs (me); gateway work predates window |
| rider-api | 100 | 70 (new) | New entry + surface + tamper/expiry tests + docs + lock (me) |
| lab-sdk | 100 | 65 (new) | New 3-test suite + wired npm test + docs + lock (me) |
| lab-db | 100 | 60 (new) | New schema-guard suite (caught a real off-by-one path bug, fixed, 4/4) + docs; entry module (tandem) |
| lab-dashboard | 100 | 95 (new) | Entry + lanes board (/lanes, claim/release/done, 8 tests) (me) |
| lab-identity | 100 | 100 (new) | Registered green; 2-test suite (me) |
| slid-phi | 100 | 95 | Honest TODO scanner + accepted-corpus issue; no code gaps left |
| site | 100 | 60 (new) | Smoke suite + wiring + Usage + lockfile (me); TODO-scan repair (me); WSL/seo follow-ups (tandem) |
| agenthq | 100 | 75 | Registered + closed via tandem PRs #131/#133; verified holding |
| warrant | 100 | new | Registered green by tandem (HMAC registry, quotas) |
| chamber | 100 | new | Registered green by tandem (AES-256-GCM seal envelopes) |
| gitdepot | 100 | new | Registered green by tandem (publish/retrieve + receipts) |
| trustream | 100 | new | Registered green by tandem (TS01 tiles) |
| pcc | 100 | new | Registered green by tandem (PCCZ family) |
| quikgater | 100 | new | Registered green by tandem (face + suite) |
| arp | 100 | new | Registered green by tandem (13-layer ACP map; replaced AcP label) |
| arn | 100 | new | Registered green by tandem (schema gate + accounting; replaced AcN label) |
| conductor | 100 | new | Registered green by tandem (task state machine + review gate) |
| awlpay | 100 | new | Registered green by tandem (multi-rail challenge) |
| pulsar | 100 | new | Registered green by tandem (binary host) |
| mcp-host | 100 | new | Registered green by tandem (`spl_<product>` tools) |
| tollkeeper | 100 | new | Registered green by tandem (toll shelf, flat prices) |
| lab-pass | 100 | new | Registered green by tandem (storefront/claim/subscriptions) |
| teachaid | 100 | 75 | Registered + closed by tandem (40-test school suite) |
| agent-rider | 100 | 70 | Registered + closed by tandem (client + verify suites) |
| agent-rider-quickstart | 100 | 95 | Registered + closed by tandem (offline dry path) |
| gitdepot-hub | 100 | 85 | Registered + closed by tandem (pytest suite) |

Dropped from the registry this window (not scored now): `acn`, `acp`
(renamed to arp/arn), `psi-meter` (was 30; unregistered, no owner).

Rubric note: scores from Nov 25 morning used the old 10x10 rubric;
the 20x5 rubric landed mid-window, which explains dips (e.g. phi-rest
100 -> 85 -> 100). Deltas across that boundary are measurement change,
not regression.

## 2. Verification evidence (this turn)

- `python gid/gid.py --passes 2` - converged after pass 1, all deltas 0.
- `npm test` (root): 5/5 pass, 0 fail.
- `npm run test:site`: 892 pass, 0 fail, 1 skipped (env-gated).
- `lab-board/dashboard npm test`: 8/8 (page + lanes claim/release/done).
- WSL cargo re-run of a CuNi arm observed green independently.
- cuni-parse: 90 (stale WSL/toolchain read) re-scored 100 after the
  channel fix; confirmed green twice since.

## 3. Merges landed (last ~24h)

- #136 GID depths run (my 31-product board work).
- #140 top100-attack follow-ups; #141 MCP all-products; #142 lanes board;
  #143 GID-96-tonight; #144 ArP/ArN brand; plus direct commits
  (WSL cargo fallback, pricing unity `lifetime_1gb_25c`, MCP v1.23).

## 4. Open PRs (action needed)

- #145 `muse/cuni-100` - WSL EXEC fallback (the mechanism behind the
  Rust 100s). Recommend: merge; it is load-bearing for 10 products'
  EXEC evidence. Verify the WSL dependency is documented for fresh boxes.
- #135 TruGame 30s demo restore - demo dir was reset away mid-session;
  confirm whether the demo is wanted in-tree before merging.
- #134 rescue/grok-wip - Grok's lab-board WIP (rider-api/sdk/cuni).
  Overlaps my committed versions of the same files. Recommend: close
  in favor of what's merged, or diff file-by-file before merging.
- #113-115 dependabot bumps (codeql-action, release-drafter) - routine.

## 5. Open issues (7)

- #137 waiver legal review - needs licensed attorney (owner).
- #138 passkeys rpIdHash/flags/counter verification - needs auth
  implementation (tandem's stated area).
- #139 accepted seo corpus - informational; pins the deliberate 95->100
  reasoning so nobody "fixes" the test data.
- #90 MarketNow certification, #63 Nano rail, #20 one vertical,
  #1 owner clicks - pre-existing, owner-side.

## 6. Uncommitted work (mine, ready for review)

- `docs/PRODUCT-CATALOG.md` - specs + features for all 49 (sourced from
  manifests, READMEs, suites read this session).
- `docs/MARKET-RANKINGS.md` - 49 products ranked by market-cap potential.
- `lab-ideas/` - 8-idea gallery site (index + 8 pages + styles).
- `gid/STANDINGS.md`, `gid/standings.jsonl` - fresh pass records.
- Deliberately NOT staged: `trugame-demo-30s/demo_frames/` (810KB
  regenerable renders; `.gitignore` added instead).

## 7. Risks and notes

- Shared checkout is still the top risk: two Muse sessions plus Grok
  in one tree caused a full worktree wipe and a forced HEAD move in
  the last 48h. The lanes board (`/lanes` + LANES.md) exists to stop
  this; it only works if all three use it.
- Tandem has 3 stashed WIP sets and an open branch; coordinate before
  anyone runs `git clean` or `reset --hard` again.
- Tandem's uncommitted pricing WIP (suite 6.9GB/3h free, $0.05/GB)
  will turn my quote-test assertions red the moment it merges - flag,
  don't be surprised. Deciding that pricing is a Corey call.
- Rust 100s depend on WSL + cargo on this box; a fresh machine without
  WSL reverts 10 products to 96 (partial credit, still shippable).
- `gid/test_gid_methods.py` was deleted in a worktree wipe and never
  restored; method-helper coverage currently has no committed test.
