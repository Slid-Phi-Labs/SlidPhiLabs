# 03 - Clickable demo checklist (setup, seed, failures)

Tick top to bottom. Every command is local; nothing deploys, sends, or spends.
Sources: `conductor/DEMO.md`, `package.json` scripts, `wrangler.toml`,
`src/index.ts` `Env`, `scripts/seed-demo.mjs`, `scripts/cuni-local.mjs`.

## A. Pre-flight (30 min before)

- [ ] Machine on power; second terminal open; browser zoom set so intent box + both columns fit without horizontal scroll.
- [ ] In `C:\Users\ptasz\conductor`: `npm install` completed (once).
- [ ] Gate green: `npm test` -> expect **52 pass / 0 fail** (`tsc` + 4 test files). If red: STOP, do not present; fallback line F0.
- [ ] `.dev.vars` contains `DEMO_ENABLED=true` (local only - never commit, never production). Without it `POST /api/demo/push` returns 404 and seed stops (`DEMO.md`, `index.ts`).
- [ ] `cuni` binary reachable for seed: default `../../cuni-langs/target/debug/cuni` relative to `scripts/cuni-local.mjs`, or set `CUNI_BIN`. Runners present: `python3` (py seat) and `node` (js seat). If missing, pre-seeded `public/demo/cuni-example.json` must already show `EXACT` - verify in secC and use fallback F5 if seed cannot regenerate it.
- [ ] Kill any stale dev server on port 8787 (your own process only).

## B. Environment variables (what to set / leave alone)

| Var | Demo setting | Why (code) |
|---|---|---|
| `DEMO_ENABLED` | `true` in `.dev.vars` only | Enables simulated pushes; 404 otherwise. Never in prod |
| `ARN_AUTH_REQUIRED` | **unset** (or `false`) | `true`/`1` fail-closes mutating routes with 401 - demo clicks would break |
| `CUNI_MAX_SEATS` | unset (=4) | 402 demo needs default 4; invalid/non-positive also -> 4 |
| `CUNI_SERVICE_URL` | leave `wrangler.toml` value; do not depend on it live | Panel EXACT tab reads the seeded JSON, not this service. Live emit without a reachable service fails honestly |
| `CUNI_ARMS_URL` | unset OK | Arms tab then shows `linked-external:... (set CUNI_ARMS_URL)` - expected, not a bug |
| `LABSTORE_URL` | unset OK | Lab-store tab probes the default URL read-only; `live:false` is an honest state |
| `ARN_VERIFY_URL` | unset OK | Only used when a rider token is presented; local demo binds `local-operator` |
| `BASE_URL` (seed shell) | unset (=`http://localhost:8787`) | Set only if dev runs elsewhere (`seed-demo.mjs`) |
| `CUNI_BIN` (seed shell) | set if `cuni` is not at the default path | See secA |

Do not paste any real API keys into demo files. The seeded "secret" is a fake
pattern that only needs to match the review regex (`sk-` + 8+ chars) - see `05`.

## C. Start + seed (exact order - order matters)

- [ ] Terminal 1: `npm run dev` -> panel at `http://localhost:8787`; open it; confirm header + `demo-shop` in repo select.
- [ ] Terminal 2: `npm run seed` -> expect: CuNi example generated, ~4 s settle wait, then task 1 pushed, task 2 pushed (flagged), task 3 open. **Seed writes the CuNi asset FIRST on purpose**: the write reloads the Worker and would wipe tasks created before it (`seed-demo.mjs`).
- [ ] Refresh panel. Verify all four before anyone watches:
 - [ ] Task *"Add a 0.5% fee..."* = `in review`, diff `src/orders.py`, no `block` finding.
 - [ ] Task *"Wire up the payments client"* = `in review`, finding **block - possible secret committed**.
 - [ ] Task *"Write a README section..."* = `open`, "waiting for agent push".
 - [ ] **CuNi exactness** tab: `status: EXACT`, seats `py, js`, stdout `0.5 / 0.0499 / 12.5`.
- [ ] Rehearse the failure beat once: Approve on the payments task -> alert `approve failed: ... blocking review finding(s)`; status stays `in review`. (Requires re-seed afterwards only if you also clicked Reject - otherwise state is unchanged.)
- [ ] Reset to a pristine run if rehearsal merged/rejected anything: restart `npm run dev` (clears MemoryStore), re-run `npm run seed`, re-verify the four checks. Budget this reset; do not "fix" state by hand-editing fixtures.
- [ ] During the demo: never re-run seed, never restart dev, never click ** Voice**.

## D. Failure -> honest fallback line (say verbatim, then follow the fix)

| # | Symptom | Likely cause | Say exactly | Fix after |
|---|---|---|---|---|
| F0 | `npm test` red | Build/code drift | "Our own gate is red, so I will not demo on top of it. Let me show you the failing test instead of a staged screen." | Fix code via the owning track; re-run gate |
| F1 | Panel: "API unreachable... Start the worker" | `npm run dev` not running | "The local worker is not running - that message is the product telling the truth. One moment while I start it." | Start `npm run dev`; wait for reload |
| F2 | Seed fails at demo push / 404 | `DEMO_ENABLED` missing | "The simulated-push route is deliberately off by default, even locally. I need to enable it in the local dev vars - never in production." | Set `DEMO_ENABLED=true` in `.dev.vars`; restart dev; re-seed |
| F3 | Tasks vanished after seed/asset write | Worker reload wiped MemoryStore | "Local state is in memory by design here, and the reload cleared it. I will re-seed rather than pretend those tasks persisted." | Re-run full seed; re-verify secC |
| F4 | Approve clean task -> alert 409 | Wrong task (open/blocked) selected | "That refusal is correct behavior for a task that is not cleanly in review. Let me select the reviewed fee task." | Select the `in review` fee task; retry |
| F5 | CuNi tab: "No example seeded yet" | `cuni-example.json` missing / `cuni` binary missing | "The exactness artifact was not generated on this machine, so I will not claim an EXACT verdict I cannot show you." | Fix `CUNI_BIN`/runners; re-seed; or present tests + `cuni-local.mjs` logic without the verdict claim |
| F6 | CuNi tab shows REFUSE | Seats diverged or a seat refused | "CuNi refused, which is the law working: identical everywhere or no emission. Here is the diff it returned." | Show `detail`/`diff`; do not re-label as EXACT |
| F7 | Dispatch/Approve -> 401 | `ARN_AUTH_REQUIRED=true` leaked into env | "Auth fail-closed is on for this environment, so anonymous local actions are refused. That is a config state, not something to click around." | Unset it for local demo; restart dev; re-seed |
| F8 | Asked to show spend-cap 402 in panel | No panel control exists (REQUIRES-BUILD) | "There is no panel button for that yet - it is on our build list. The cap itself is real at the API, and I can show the tested 402 response in the terminal." | Use `05` sec4 terminal call only if a terminal is already framed; else defer |
| F9 | Asked for evidence export file | No export route/button (REQUIRES-BUILD) | "Receipts are viewable live and readable as JSON today. A one-click export bundle is not built yet, and I will not mime one." | Show Platform/Evidence tabs + `GET /api/receipts` JSON |
| F10 | Lab-store `live:false` / arms `linked-external:` | Defaults without configured URLs | "Those surfaces are linked, read-only status - unconfigured here, and the panel says so instead of faking health." | Configure URLs only if the venue provides them |
| F11 | Browser shows stale tasks | 3 s poll (`app.js`) | "The panel polls every three seconds - giving it one cycle." | Wait 3 s; hard-refresh once |

## E. Post-demo (2 min)

- [ ] Leave the merged/rejected end-state on screen for questions; screenshot only with audience consent.
- [ ] Stop `npm run dev` (your terminal only). Note: nothing persisted - saying "it is saved" would be false for MemoryStore.
- [ ] Log any F-row hit + exact clock time in your presenter notes; REQUIRES-BUILD asks go to the product backlog, not into the script.
