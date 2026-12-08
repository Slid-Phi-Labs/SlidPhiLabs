# Track Cuni Products - cycles 041-060 log

Fence: writes only in `Agent-Rider-Network/arms` and
`SlidPhiLabs/docs/products/cuni`. Read-only elsewhere; shared protocol
in ArN/ArP never forked or edited. No spend, no commits, no sends.
Baseline at open (2026-11-28): arms porcelain = 12 untracked
(4 manifests, 4 READMEs, 4 wrappers; `arms/README.md` tracked clean),
cuni docs = whole folder untracked; branches ARN `main`,
SlidPhiLabs `work/side-channel-mitigations-2026-11-28`.

| Cycle | Action | Evidence (opened / ran) | Result |
| --- | --- | --- | --- |
| 041 | Boot + inventory + baseline gates | psi identity/goals/env-model + observatory tail 15 (newest 2026-11-25, stale); planner handoff part 1; listed arms (13 files) + cuni docs (7 files + examples/golden); porcelain both fences | Baseline recorded; gates next cycle |
| 042 | Baseline gate run | `pytest test_products.py -v` 6 passed + 12 subtests; `examples/verify_offline.py` 5/5 PASS + ALL OFFLINE EXAMPLE CHECKS PASSED; `len(cuni_protocol.ALL_ACTIONS)` = 37 | Green; matches parent baseline |
| 043 | Price/endpoint triangulation (read-only) | `catalog.csv:9-12` cuni 10/2/25/25; `rider-x402/server.py:242` PRODUCTS cuni 10/2/25/25; `rider-x402/CUNI-ARMS.md:11-14`; 4 manifests + 4 wrapper PRICE_CENTS | No price drift in fence; all four sources agree |
| 044 | Server proof-shape read (read-only) | `server.py` run_product seats ~786, check ~803, emit ~842 + refusal ~832, ingest ~873 + refusal ~866; `_cuni_langs` ~741; MAX_IN/MAX_OUT :233-234 | Manifest fields = server keys all 4 arms; found ingest has no MAX_OUT check (emit does) |
| 045 | Catalog cross-check (read-only) | `docs/PRODUCT-CATALOG.md:85-101` secB nine Rust arms; `docs/site/llms.txt:77` cuni-check 0.05 | Drift recorded in DRIFT-NOTES #2/#3; outside fence, not edited |
| 046 | arms/README identity check | Opened `arms/README.md`: Python code in `.md` (shebang + ARMS tuple), arm descriptions contradicted manifests/server; search found no importers; `git ls-files arms` = only README tracked | Safe to rewrite as pointer markdown |
| 047 | Fix arms/README pointer | Rewrote `arms/README.md` as markdown table (arm/wrapper/manifest/endpoint/price) pointing at protocol source, PRODUCT-PLAN, EMBEDDING, CUNI-ARMS; declared non-authoritative for price | Planner T4 first win landed; pinned by test |
| 048 | PRODUCT-PLAN pointer + seats proof fix | Removed dead `[Cuni Exactness Protocol](../..)` link; seats "id, name, file extension per seat" (false vs server seats return) replaced with count + first-12-ids wording | Buyer-proof wording now matches server |
| 049 | Caps + refusal wording accuracy | PRODUCT-PLAN emit "500 bytes" -> 500 characters of decoded stderr; ingest caps de-promised 16 MB out; EMBEDDING blanket caps split per op; ingest `?from=` lowercasing documented | No doc in fence promises what server does not do |
| 050 | Manifest wording sync | `cuni-emit.json` refusal note bytes -> characters; `cuni-ingest.json` params lowercase note + caps "(no server out-cap check on ingest)"; JSON round-trip style verified byte-identical before edit (sort_keys compact) | Manifests match plan + server; test_products still green |
| 051 | Wrapper edge probe (pre-fix) | Probe script in TEMP: missing `--file`, malformed receipt, forged verdict, wrong pubkey, missing receipt all rc=1 with Traceback; emit `--target ""`/`rs&admin=1`/` rs ` all rc=0 with raw URL; ingest `PY` rc=1 (server lowercases) | 3 defect classes confirmed with receipts |
| 052 | Clean errors in check + seats wrappers | `cuni_check.py`, `cuni_seats.py`: OSError/JSON/verify exceptions -> one-line SystemExit, rc semantics unchanged | Re-probe: tb=False, messages name the failure |
| 053 | Clean errors + target hygiene in emit | `cuni_emit.py`: same clean errors; target stripped (like server), must match `[A-Za-z0-9][A-Za-z0-9._-]*`, URL-quoted; placeholder shape kept | `rs&admin=1` and empty now rc=1 clean; ` rs ` prints `?target=rs` |
| 054 | Ingest ext parity with server | `cuni_ingest.py`: explicit `--from` alias for `--from-ext` (README form no longer relies on argparse abbreviation); value stripped+lowercased before `[a-z0-9]+` check, URL prints normalized ext; clean errors | `--from py` and `--from-ext PY` both print `?from=py`; `p.y`/empty still refused |
| 055 | Cap + tamper negatives re-verified | Sparse 8 MiB+1 file -> "input exceeds 8 MB cap" rc=1 clean (check/ingest probed, emit same code path); forged -> TAMPERRED_INNER, wrong pubkey -> TAMPERED_OUTER, both one-line rc=1 | Negative paths keep correct rc with no traceback |
| 056 | Golden receipt deep check | Opened `golden/golden_receipt.json` + pubkey + README: version `cuni-audit-envelope/1`, audit `cuni-arms/golden`, action `run.started`, verdict `RECORDED`, pubkey 64 hex chars; no generator script in folder | Shape pinned in tests; missing generator recorded DRIFT-NOTES #4 |
| 057 | Example coverage audit | `verify_offline.py` read line-by-line: 5 checks (check envelope, emit+ingest envelopes, seats key ids = 2, golden verify, tamper negative VerifyFailure); exits 1 on first FAIL | Coverage real for all 4 arms; unchanged, still 5/5 |
| 058 | Durable edge tests added | New `test_wrapper_edges.py` (this folder): constants vs manifests + server field sets, clean-error matrix (4 wrappers x 4 bad receipts), cap, emit injection, ingest alias/case, golden shape, README/plan wording regressions | 11 tests; combined run next cycle |
| 059 | Drift notes for outside-fence items | New `DRIFT-NOTES.md`: ingest MAX_OUT gap, llms $0.05 surface question, PRODUCT-CATALOG 9-arm name collision, golden generator absent, TAMPERRED spelling, check `--timeout 10` internal detail - each with file:line and exact ask | Nothing outside fence edited; asks are explicit |
| 060 | Batch gate + fence close | `pytest test_wrapper_edges.py test_products.py -v` = 17 passed, 44 subtests; verify_offline 5/5 (inside test_example_runs_green + direct run at 042); protocol 37; porcelain re-checked both fences | See close note below |

Close note (060): delta vs open = edited `arms/README.md` (tracked,
now modified), `arms/cuni_check.py`, `arms/cuni_emit.py`,
`arms/cuni_ingest.py`, `arms/cuni_seats.py`, `arms/cuni-emit.json`,
`arms/cuni-ingest.json` (all previously untracked, still untracked),
`docs/products/cuni/PRODUCT-PLAN.md`, `docs/products/cuni/EMBEDDING.md`
(untracked folder), plus new `test_wrapper_edges.py`, `DRIFT-NOTES.md`,
and this log. No file outside the two fence folders was written.
Manifest JSON files gained a trailing newline on rewrite. Pytest
`__pycache__` churn inside the cuni folder only. Rollback: every edit
is uncommitted; revert by discarding these working-tree changes
(operator action - this track never runs checkout/reset/clean).
Unresolved: the six DRIFT-NOTES asks (server/catalog/site owners),
and committing the whole uncommitted layer remains the operator's
exact ask from the planner handoff.
