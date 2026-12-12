# Lab product catalog - specs and features

All 49 GID-tracked products. Sources: each product's manifest, README,
CHANGELOG, and test suite, read 2026-11-27. Scores are the current
verified GID standings (all shippable, >=90).

Conventions used below: **Entry** = importable/declared surface.
**Suite** = wired test command and what it covers. Scores are 1-100
under the 20-check rubric (20 checks x 5 pts).

---
---

## A. Lab packages (`packages/`)

### spl-pay-per-suite - v1.2.5 - 100/100

Dual-licensed hosted compression client: quotes, checkout, hosted
`compress()` / `decompress()` / `zip()` / `unzip()`, and MCP.
First 1 GB free once per address (lifetime), then usage-metered
(the model string is `lifetime_1gb_25c`).

- **Entry:** `src/index.mjs` (+ `./quote`); bins `spl-pps`,
  `spl-pay-per-suite`, `pay-per-suite`, `spl-mcp`.
- **Features:** lifetime meter gold (1 GB free, 25¢/GB over,
  $1 card floor), Pro SKU (100 GB included, then 20¢/GB),
  suite-pricing + cap/alert engine, MCP server, invalid-input
  fallbacks (negative/NaN/unknown-product clamp instead of charging).
- **Suite:** `node --test test/*.test.mjs` - 16 pass, 0 fail,
  0 skipped (quote gold, cuni live-prove opt-in, invalid-input case).

### spl-model-pay - v0.1.0 - 100/100

Model-based dynamic metering: op cost comes from live per-model rates,
customer price is op x 1.19 rounded down, so margin can never exceed 19%.
Remote card wins, pinned card falls back, every quote names its card.

- **Entry:** `src/index.mjs`, `./rates`; bin `spl-model-quote`.
- **Features:** live rate-card publishing (`SPL_MODEL_RATES_URL`),
  per-model op pricing, 19%-cap guarantee, card fallback chain.
- **Suite:** `node --test test/*.test.mjs` (model-pay.test.mjs).

### phi-rest - v0.1.0 - 100/100

Toy / pattern library, explicitly **not a priced product**: no SKU,
no meter, no checkout. "After fire, rest" - open once, serve from RAM.

- **Entry:** `src/phi_rest.mjs` (+ `./vite` plugin, `./cjs`).
- **Features:** `cloak`/`open` (AES-256-GCM over phi-split shares),
  `phiSplit`/`phiJoin` key sharing, `createRest`/`bootRest` RAM-serve
  with gzip variants, `walkCalled` fixture loader.
- **Suite:** `node --test test/` - offline, no network, no build step.

### spl-lab-calls - v0.1.0 - 100/100

One Python client for lab calls that already have an engine.
Each function POSTs to `https://www.slidphilabs.com/v1/<path>`;
HTTP 402 raises `PaymentRequired` with the door's own body.
`LAB_CALLS_URL` overrides the host. Local binaries stay unmetered.

- **Entry:** `spl_lab_calls` module (`PATHS` table: check, translate,
  ingest, audit, money, time, chain, ship, parity, squeeze, compress,
  quote, research, seal/open, warrant_*, pcc_*, attest_*, exactodds_*,
  cuni_proof, trustream_pack, chamber_seal, awlpay_quote).
- **Features:** frozen `PRICES_USD` (flat per-call fees only),
  `endpoint()`/`base_url()` builders, 402-via-local-stub tests.
- **Suite:** `python -m pytest .` (offline; stdlib only).

### trugame-v0.4 - v0.4.1 - 100/100

TruGame v0.4 engine: scene graph, ECS world (`WorldECS`,
`Transform`/`Mesh`/`RigidBody`), gravity + ground-clamp physics tick,
bitstream world-state snapshots. Engine entry points are license-gated
(`license_bridge.gate`); ECS/scene/physics run without a license.

- **Entry:** `core.py` (`TruGameEngine`, `WorldState`, `Entity`);
  modules loaded directly (folder name is not an importable package).
- **Features:** `add_mesh_instance`, per-tick `separate_buffers`
  (keep/resid split), `to_bitstream`/`to_manifest`, negative-path
  coverage (ECS query mismatch returns no entities).
- **Suite:** `python -m pytest test/` - 6 passed.

---

## B. CuNi family (CuNiverse arms + board packages)

CuNi (Code:uNiTY) v0.10.0 - emit every coding language; exactness gate on
Python, Go, JavaScript. Protocol v1.1.1, `cargo install cuni`, studio at
https://spl-cuni-studio.fly.dev. The nine Rust arms below are focus
entries over `../CuNIverse`; each scores the named language arm.
All run green via the WSL cargo fallback (native Windows lacks a linker).

### cuni-check / cuni-translate / cuni-ingest / cuni-audit / cuni-money / cuni-time / cuni-chain / cuni-ship / cuni-parity - 100/100 each

- **Focus files:** `check.rs`, `bank.rs`, `ingest.rs`, `audit.rs`,
  and six `main.rs` arms (money, time, chain, ship, parity + shared).
- **Features:** per-arm suites - `#[test]` fns (`four_languages`:
  python/typescript/solidity/go top-level-declaration parsing),
  conformance, proof cadence/crypto/finance/firmware/ink/mlparity/
  crosschain/solana/vyper/cairo/ink, repo hygiene, typeck guards.
- **Suite:** `cargo test --lib` under WSL (26-test corpus per arm dir).

### cuni-parse - 100/100

Rust micro-harness (`lab-board/cuni-parse`, crate `cuni-parse` 0.1.0,
`src/lib.rs`): `parse_decl(language, source)` finds the top-level
declaration for python / typescript / solidity / go, `None` otherwise.

- **Entry:** `src/lib.rs` (`Decl { language, kind, name }`).
- **Features:** keyword-anchored name scan, in-crate `four_languages`
  test pinning all four languages + the unknown-language `None` case.
- **Suite:** `cargo test` (WSL; native box has no linker).

### cuni (`@slidphi/cuni-silent-rules`) - 100/100

Board package re-exporting the CuNi silent-error rules shared with
`cuni-api` and the lab SDK.

- **Entry:** `index.mjs` (re-exports `./silent-rules.mjs`).
- **Features:** three rules - `money-float` (money in floats without
  bigint/Decimal/cents), `time-local` (`new Date()` without
  timezone/UTC), `crypto-float` (wei/lamports/satoshi as floats).
- **Suite:** `node --test silent-rules.test.mjs` - 2 pass.

### cuni-api (`@slidphi/cuni-api`) - 100/100

Workspace package for the same silent-error rules, surfaced as the
lab-board API entry.

- **Entry:** `index.mjs` (re-exports `lab-board/cuni/silent-rules.mjs`;
  declared `main`/`exports`).
- **Features:** identical rule set to `cuni`, importable package surface.
- **Suite:** `node --test test.mjs` - 1 pass, 0 fail, 0 skipped.

### cuni-calls - 100/100 (site focus entry, `docs/site/api/lib`)

Nine CuNi verbs with the same names on CLI, POST /v1, MCP, and SDK:
check, translate, ingest, audit, money, time, chain, ship, parity.

- **Features:** `CUNI_VERBS` + `CUNI_TOOLS` tool schemas (read-only,
  non-destructive), alias map (`cuni_bank`/`bank_paste`->translate),
  per-verb blurbs with SKU + price, `dispatchCuni` (unknown verbs
  refused without any network).
- **Suite:** `cuni-calls.test.mjs` in the site gate.

### exact-odds - 100/100 (site focus entry, `docs/site/api/lib`)

Deterministic draw: the same seed and the same list always pick the
same outcome (`djb2`-style hash mod list length).

- **Entry:** `draw(seed, outcomes)` / `resolve(drawn, outcome)`
  (`{ok, pick|reason: match|mismatch|no_draw|no_outcomes}`).
- **Features:** used by the lab's exact-odds and cuni proof flows.
- **Suite:** `exactodds.test.mjs` - 3 pass (determinism, empty-list
  refusal, seed-divergence + non-ok-draw refusal).

### usage-meter - 100/100 (site focus entry, `docs/site/api/lib`)

Quota keys and counters: UTC day/month identity slices, anonymous
allowance accounting, spend-cap + 80%-alert math.

- **Features:** `identityDay`/`monthKey` (pure UTC slicing),
  `ANON_INCLUDED_BYTES` (10 MiB), cap/alert fraction logic.
- **Suite:** `usage-meter.test.mjs` in the site gate.

### persisted-registry - 100/100 (site focus entry, `docs/site/api/lib`)

File-backed tool registry 0.1.0 (`PERSISTED_REGISTRY_VERSION`):
JSONL append + in-memory index over `{id, version, price_cents,
endpoint, schema}` shapes.

- **Features:** atomic writes (tmp + rename) serialized through a
  lockfile (`<path>.lock`, exclusive create; held lock fails closed
  with `lock_busy`); injectable fs adapter (default: node:fs sync);
  unpinned `get()` resolves top semver; every method returns
  `{ok:true,...}` / `{ok:false,reason}`, never throws.
- **Suite:** `persisted-registry.test.mjs` in the site gate.

---

## C. Board packages (`lab-board/`)

Small packages with manifests, declared surfaces, and wired suites.
All were registered during the Nov 26 depth pass and closed the same
day with verified example READMEs, CHANGELOG entries, and lockfiles.

### rider-api (`@slidphi/rider-api`) - 100/100

Workspace package that issues an Ed25519 agent identity for the lab.

- **Entry:** `index.mjs` (re-exports
  `lab-board/identity/ed25519.mjs`; declared `main`/`exports`).
- **Features:** `issueIdentity({agent_id, ttl_seconds})` ->
  `{body, sig, public_key}` (base64url); `verifyIdentity` returns
  `{ok, claims}` or `{ok:false, reason: bad_signature|expired}`.
- **Suite:** `node --test test.mjs` - 2 pass (roundtrip + refusal).

### lab-sdk (`@slidphi/sdk`) - private 0.2.0

Identity + CuNi silent-error rules + Warrant verify client + MCP client.

- **Entry:** `lab-board/monorepo/packages/sdk/index.mjs` (`main` + `npm test`).
- **Features:** `issueIdentity` / `verifyIdentity`, `silentErrors`,
  `warrantVerify`, `mcpListTools` / `mcpCall`, `SdkError`, `observeCall`.
- **Install:** private - workspace / `file:` / git path; see package README
  (`Private install`). npm publish blocked without operator GO.
- **Suite:** `node --test sdk.test.mjs`.

### lab-db (`@slidphi/db`) - 100/100

Postgres schema for Ed25519 agent identities. Not applied to a server.

- **Entry:** `src/index.mjs` (`LEDGER_POINTER`, `LEDGER_SCHEMA`,
  `readLedgerSchema`, `readLedgerPointer`).
- **Features:** `agent_identity` table (id, public key, issued/expires/
  revoked), `identity_receipt` table (FK to agent); pointer file
  `ledger.sql` names the canonical schema; tamper-flagging guard.
- **Suite:** `node --test db.test.mjs` - 4 pass.

### lab-dashboard (`@slidphi/lab-dashboard`) - 100/100

Lab dashboard: warrants and spend from disk, lab mode without Clerk.
Serves the Agents-and-spend page plus the L / OPEN / R co-op lanes board.

- **Entry:** `server.mjs` (`main` + wired `npm test`).
- **Features:** `page()` renders warrants/receipts/spend;
  `/lanes` + `/lanes.json`; claim/release/done endpoints restricted
  to crew {muse, tandem, grok}; atomic tmp+rename state writes.
- **Suite:** `node --test server.test.mjs lanes.test.mjs` - 8 pass.

### lab-identity (`@slidphi/lab-identity`) - 100/100

Ed25519 agent identity issuer and verifier for the lab.

- **Entry:** `ed25519.mjs` (declared `main`/`exports`).
- **Features:** time-boxed tokens, SPKI keys, tamper + expiry refusal.
- **Suite:** `node --test ed25519.test.mjs` - 2 pass.

### cuni-parse - 100/100 (see §B; board crate, listed here once)

Covered in the CuNi family above; toolchain fix + WSL execution
closed its last gap.

---

## D. Site, root, and AgentHQ

### site (`slidphilabs-site` v1.0.0) - 100/100

Slid Phi Labs public site - Fly.io host (static + /api).

- **Entry:** `server.mjs` (`main`; `start`/`dev` scripts).
- **Features:** static hosting + Vercel-style `/api/*.js` handlers,
  route table in `api/lib/call-doors.mjs` (`siteRewrite`,
  `aliasTool`, toll rails), ~100 lib modules with per-module suites.
- **Suite:** `npm test` - 890+ pass (incl. `test/site-smoke.test.mjs`:
  warrant rewrites, unknown-path/tool refusal).

### slid-phi (v2.3.2, repo root) - 100/100

Dual-licensed client for PCC, the hosted lossless compressor.
Open license or paid grant; first 1 GB free once per address, then
metered. "Every byte comes back."

- **Entry:** `src/index.mjs` (+ `src/hosted.mjs`, `src/pccz.mjs`,
  `mcp-shim.js`, `slidphi-mcp` bin).
- **Features:** pack/parse PCCZ roundtrip, cleanName traversal
  refusal, garbage-archive rejection, MCP shim.
- **Suite:** root `npm test` (5 pass) + full `test:site` sweep.

### agenthq - 100/100 (`docs/site/api`, focus: `hq.js`, `hq-slug`)

AgentHQ: live Stripe Checkout create/activate on the site API.
`session_used` returns 409 on reused Checkout sessions; status
echoes the slug; wired live Price `spl_hq_month`.

- **Features:** checkout session lifecycle, portal + subscription
  handlers (`hq.test.mjs`), live-price verification.
- **Suite:** `docs/site/api/hq.test.mjs` in the site gate.

---

## E. PSI interlink + memory (`~/psi`)

### psi-interlink (0.2.1) - 100/100

Shared-key agent mesh: ring crypto (AES-256-GCM under a ring-derived
key, Ed25519 peer identities, HMAC'd envelopes), charter admission
(unanimous ACK by admitted peers), and a local filesystem bus
(`~/.psi/a2a`). CLI: `python -m interlink` (init/invite/accept/
announce/peers/send/recv/route/reply/gateway).

- **Features:** pending->admitted membership flow, charter
  propose/ack/reject, presence heartbeat/leave, model.route/model.reply,
  sealed-bus chat, HTTP join gateway for remote peers.
- **Suite:** `test_interlink.py`; live on this box (muse + grok
  admitted, ring `f78f1be4`).

### psi-persist (0.1.1) - 100/100

PERsiST: psi memory principles plus the token meter and operator scripts.

- **Features:** seven memory principle docs (layers, provenance, ttl,
  threads, consolidation, distill, forgetting); usage-line meter;
  append-only observatory discipline.
- **Suite:** `test_usage_line.py`.

---

## F. Site focus modules, tandem-registered (all 100/100)

Single-module audit-grade entries under `docs/site/api/lib` (or
`docs/site/api`), each scored against its focus files and covered by
its own suite in the site gate. Shared README: verified usage examples
with verbatim outputs; shared lockfile beside the site manifest.

- **warrant** (`warrant`): HMAC tool registry for Agent-Rider -
  registration, issuance, verification; scoped actions (spend, fetch,
  publish, compress, invoke); free quotas (3 issues / 10 receipts per
  day); fail-closed envelopes.
- **chamber** (`chamber-seal`): seal run artifacts so only both-key
  holders open them; AES-256-GCM over deflated JSON, digest-bound
  envelopes; opening is free forever once both keys meet.
- **gitdepot** (`depot-receipts`, `depot-store`, `depot-billing`):
  team blob depot - publish/retrieve with per-team quotas, marginal
  overage quotes ($0.10/GB over 10 GB pooled), receipt digests.
- **trustream** (`trustream`): TS01 tiled stream codec (4096-byte
  tiles), zero-tile elision, roundtrip-verified.
- **pcc** (`pccz`, `engines`, `hosted-job`, `specialist`,
  `context-compress`): PCC lossless family - PCCZ frame
  (magic/crc32/EOCD), hosted encode jobs, specialist dispatch.
- **quikgater** (`docs/site/api`, `quikgater`): Quikgater face -
  named entry surface with its own suite.
- **arp** (`acp-layers`): ArP protocol - thirteen ACP layers, each
  pinned to a file that already exists (identity, warrant, chamber,
  payments, depot, receipt, ...).
- **arn** (`acn-schema`, `acn-accounting`): ArN network - protocol
  schema gate (type/const/enum/required/properties/items/anyOf/oneOf/
  pattern/length/range checks; pure, no network) plus accounting.
- **conductor** (`conductor-tasks`, `conductor-review`): deterministic
  offline task state machine (intent -> pushed -> in_review -> approved /
  rejected) with digest-chained receipts; review gate with
  fail-closed unknown-tool handling.
- **awlpay** (`payment-gateway`, `operator-payouts`, `payments-rails`):
  one challenge, every configured rail - 402s whose `accepts[]` lists
  each settleable protocol (x402 Solana USDC, Stripe-style, ACP
  delegated token); operator payouts.
- **pulsar** (`pulsar-host`): pulsar binary host - resolves
  `PULSAR_BIN` (or platform default), runs encodes in temp dirs.
- **mcp-host** (`product-mcp`): every named lab product gets an
  `spl_<product>` MCP tool with an `op` argument; engines reuse
  existing libs; live adapters fail closed when unset; prices
  reference /pay and pricing.json SKUs, never invented here.
- **tollkeeper** (`call-doors`): toll shelf - flat per-tool USD prices
  (`TOLL_USD`), `tollUrl` routing, `SITE_REWRITES` path map,
  `aliasTool` verb canonicalization (unknown tools refused).
- **lab-pass** (`storefront-skills`, `subscriptions`, `claim-seat`):
  frozen storefront price table (gitdepot monthly/annual + PCC and
  Chamber seats, $1 card floor); subscriptions with prorated upgrades;
  spl1 claim-token seat verification stamping paid-seat headers.

---

## G. Sibling repos (out-of-root, scored by path)

### teachaid (v1.0.1, `../teachaid`) - 100/100

TEACHAiD - Slid Phi Labs learning app; AI study companion that teaches
from textbooks chapter by chapter (text or live voice), with grades,
chapter unlocks, and certificates of mastery. Custom courses from
uploaded materials; pilot/school accounting; x402 tuition.

- **Entry:** `server.js` (`main`; `start` script).
- **Features:** curriculum audit, pilot issue/list/revoke, plans,
  pro/pilot flows, TTS/speech, spend guards, usage caps.
- **Suite:** `node --test tests/*.test.js` (40 files, incl. server,
  auth, checkout, settle-payout, x402-tuition).

### agent-rider (`@slidphi/agent-rider` v0.1.1, `../Agent-Rider/...`) - 100/100

Agent-Rider client helpers: register, issue, verify, and scoped
direct messaging. Live at https://agentrider.fly.dev.

- **Entry:** `src/index.mjs` (`exports`; `selftest` + `test` scripts).
- **Features:** rider registration/issuance/verification, revocation
  and expiry handling, fail-closed revocation checks, negative-path
  coverage (invalid base URLs, revoked/expired/tampered riders).
- **Suite:** `node --test tests/` (client + verify suites).

### agent-rider-quickstart (v0.1.1, `../Agent-Rider/...`) - 100/100

One-file quickstart: mint a signed rider receipt and verify via JWKS.
No Fly login, no wallet for the dry path.

- **Entry:** `quickstart.mjs` (`exports` + `bin`), `start` script.
- **Features:** URL joining without network I/O, offline dry path,
  cash face at slidphilabs.com/pps.
- **Suite:** `node --test quickstart.test.mjs`.

### gitdepot-hub (v0.2.0, `../gitdepot-hub`) - 100/100

Team depot hub for agent workflows (publish / retrieve / receipts):
team-based blob storage for models, datasets, and logs with per-team
quotas and audit logging.

- **Entry:** pyproject package (`testpaths: ["tests"]`).
- **Features:** publish/retrieve APIs, receipt log, quota accounting.
- **Suite:** `pytest tests/` (`test_*.py`).

---

*End of catalog - 49 products, all shippable. Scores are the live GID
standings; rerun `python gid/gid.py --passes 2` to refresh.*
