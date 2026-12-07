# Cuni products — drift notes (read-only findings outside this fence)

Recorded in cycles 041-060. These name files this track may not edit;
each is an exact ask for the owning track/operator, not a silent fix.
Verified by opening every cited file on 2026-11-28.

1. Server ingest has no output cap. `rider-x402/server.py` defines
   `MAX_OUT = 16 * 1024 * 1024` (:234) and enforces it in the emit
   branch of `run_product` (~:839), but the ingest branch (~:846-876)
   returns the raised `.cuni` with no size check. Product docs in
   this folder no longer promise a 16 MB ingest out-cap. Ask: server
   owner adds the same check to ingest, or confirms the asymmetry is
   intended.
2. Site price surface uses a different number. `docs/site/llms.txt:77`
   lists `cuni-check | 0.05 | first 100 checks/month free` (site SKU
   dollars) while the hosted x402 run is 10c everywhere in this
   fence (`PRODUCTS` in `rider-x402/server.py:242`, catalog.csv
   `cuni,check,10`, `arms/cuni-check.json`). Honesty: the $0.05 site
   door and the 10¢ x402 check door are different check products, not
   one SKU at two prices; keep them labeled as separate doors.
3. The lab catalog names a different cuni-check. `docs/PRODUCT-CATALOG.md`
   §B (:93) lists nine Rust focus arms over `../CuNIverse`
   (cuni-check/translate/ingest/audit/money/time/chain/ship/parity)
   and does not list the four x402 products (check/seats/emit/ingest)
   at all, so "cuni-check 100/100" there is the Rust `check.rs`
   focus entry, not this product. Ask: catalog owner adds the four
   hosted products as their own entries or renames the focus rows.
4. Golden receipt has no shipped generator. `golden/README.md` says
   to regenerate via "the documented generator path", but no
   generator script exists in this folder (folder holds only the
   receipt, its pubkey, and the README; `examples/verify_offline.py`
   verifies, it does not generate). The receipt itself pins
   `audit_id: cuni-arms/golden`, action `run.started`. Ask: ship the
   generator beside the golden, or correct the README to say the
   receipt is regenerated from the ArN test modules by hand.
5. Upstream verifier spelling. Forged-receipt failures surface as
   `TAMPERRED_INNER` / `TAMPERED_OUTER` from
   `accountable-crew/receipts/cuni_envelope.py` (read via wrapper
   output). Cosmetic only; wrappers now print it as a clean
   one-line refusal. No behavior change requested.
6. Check gate seat detail. The server check branch runs
   `cuni check --only <_CHECK_SEATS> --receipt --timeout 10`
   (per-seat harness timeout 10 s inside the 120 s run cap,
   `rider-x402/server.py` ~:795). Manifests state only the 120 s
   cap, which is accurate; the 10 s detail is server-internal and
   intentionally not promised to buyers.
