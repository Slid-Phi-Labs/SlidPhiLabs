# Cuni in ArN/ArP - embedding statement

What of Cuni lives in the network, and what the products sell.
Normative split: the network owns meaning, the products sell runs.

## Lives in the network (ArN) - shared, never forked

- The Cuni Exactness Protocol: 37 actions
  (`Agent-Rider-Network/cuni_protocol.py`: 12 existing crew actions +
  25 new; `build_action` requires a verdict, rejects unknown actions
  and missing fields, `_canon_safe` coerces floats away at record time).
- The receipt format `cuni-audit-envelope/1`
  (`accountable-crew/receipts/cuni_envelope.py`, wrapped by
  `receipts.py`): canonical JSON, seat-signed inner + issuer-signed
  outer via `CrewTrail`, offline verify, per-line tamper detection,
  floats rejected at emission.
- The chamber: isolated `chamber/<run-id>/trail.jsonl` per run, booted
  by `arn_instance.py` (which only wires the core loop - arms and
  drop-ins stay separate by reference).
- The evidence pack (`Agent-Rider-Network/evidence/`): exporter,
  verifier, control map, risk register, incident workflow - the format
  auditors check, with round-trip + tamper tests.

## Lives in the wire protocol (ArP) - message types, not runs

- `warrant.offer` / `warrant.accept` + `hire.*` message types that carry
  check-kind records between peers; the ArP side names the messages,
  Cuni attests their content.
- Seat identity binding: the receipt binds the seat's Rider agent_id in
  the record body so the Ed25519 action key and the Rider ES256 JWT
  layer cross-check.

## Lives in the products (cuni-check / seats / emit / ingest) - sold runs

- Hosting the `cuni` binary + seat toolchains behind x402 endpoints on
  `rider-x402` (prices: check 10c, seats 2c, emit 25c, ingest 25c).
- Caps and SLOs: 8 MB in and 120 s per run on the data ops
  (check/emit/ingest); 16 MB out is enforced on emit only - the
  current server ingest path does not check output size, and
  check/seats return small JSON summaries. Uptime, latency,
  per-seat success stats, support.
- Buyer proof is always a receipt *in the shared format*, verifiable
  offline against `golden/golden_receipt.json` with
  `examples/verify_offline.py`. No product may invent receipt fields
  that the shared verifier rejects; format changes travel as
  `protocol.upgraded` actions through ArN.
