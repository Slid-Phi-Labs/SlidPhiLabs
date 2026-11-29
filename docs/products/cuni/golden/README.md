# Golden receipt

`golden_receipt.json` is a REAL `cuni-audit-envelope/1` check-kind envelope:
`run.started` + `job: golden-demo`, verdict `RECORDED`, seat-signed inner,
issuer-signed outer, built with the same `receipts` + `cuni_protocol`
modules the ArN tests use. `golden_issuer_pubkey.txt` is the hex Ed25519
issuer pubkey its outer signature verifies against.

`examples/verify_offline.py` verifies this file with no network: hash +
inner seat signature + outer issuer signature, plus a tamper negative.
Regenerate only by re-running the documented generator path (same modules,
fixed `audit_id`/`issued_at`); never hand-edit the receipt.
