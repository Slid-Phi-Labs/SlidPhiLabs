# Cuni Hosted Ops — Product Plan (TRACK PRODUCTS)

Cuni stays embedded in ArN/ArP as the shared exactness layer. The four hosted
ops ship as SEPARATE products: hosted runs, SLAs, and support. One page per op.

Shared, never forked: the Cuni Exactness Protocol — 37 actions in
`Agent-Rider-Network/cuni_protocol.py` — and the receipt format
`cuni-audit-envelope/1` (`accountable-crew/receipts/cuni_envelope.py`).
Products sell runs of the protocol, never their own copy of it.

Live base for all four hosted ops: `https://rider-x402.fly.dev/api/x402/cuni/<op>`.
Priced per call in USDC on Base; humans may pay the same prices via Stripe
or invoice. Unpaid POSTs return HTTP 402 with payment requirements.

## 1. cuni-check — verify one program, get a verdict

- What it does: runs the `cuni check` exactness gate over one `.cuni`
  program on the seats whose toolchains are present (py always, plus any
  of go/js/ts/c/rs/cpp with tools installed) and returns a verdict.
- Endpoint: `POST /api/x402/cuni/check` with JSON body
  `{"data": "<base64 of prog.cuni>"}`.
- Price: 10c per call (`cuni,check,10` in the sponsors catalog).
- Proof the buyer gets: `{in_bytes, sha256_in, seats_run, seat_count,
  exactness_pass, gated_langs, harness_tail}` — the input hash binds the
  verdict to exactly what was checked; `harness_tail` shows the last 8
  harness lines.
- Stays in ArN/ArP: the exactness law itself (what PASS means), the
  `cuni-audit-envelope/1` receipt shape, the 37-action protocol.
  Product owns: hosting the binary, seat toolchain upkeep, the 120s
  run cap, uptime/SLA on the endpoint.

## 2. cuni-seats — list the seat catalog

- What it does: returns a summary of the 53-entry language catalog
  (`cuni --list-langs` / `cuni check --all`): the live seat count plus
  the first 12 seat ids. Per-seat names/extensions stay server-side
  (`_cuni_langs` in `rider-x402/server.py`); they are not in the
  response body.
- Endpoint: `POST /api/x402/cuni/seats` (no body needed).
- Price: 2c per call (`cuni,seats,2` in the sponsors catalog).
- Proof the buyer gets: `{seat_count, sample (first 12 ids), note}` —
  a live count plus a sample; the full catalog drives `emit --target`
  and `ingest ?from=` choices.
- Stays in ArN/ArP: seat identity semantics (seat key ids in chamber
  trails), the protocol's seat-signed inner envelope rule.
  Product owns: keeping the catalog current with the bundled `cuni`
  binary, docs mapping seats to toolchains.

## 3. cuni-emit — lower one program to one seat language

- What it does: runs `cuni --emit-all` on one `.cuni` program and vends
  the lowering for the requested target seat.
- Endpoint: `POST /api/x402/cuni/emit?target=<seat-id>` with JSON body
  `{"data": "<base64 of prog.cuni>"}`; unknown targets are rejected
  with `InputError` naming the catalog.
- Price: 25c per call (`cuni,emit,25` in the sponsors catalog).
- Proof the buyer gets: `{in_bytes, out_bytes, sha256_in, sha256_out,
  target, ext, payload_b64}` — both hashes, so the buyer can re-hash
  both sides; or `{refused: True, target, in_bytes, sha256_in, reason}`
  with the first 500 characters of decoded tool stderr when the seat
  refuses.
- Stays in ArN/ArP: what a legal lowering is, the envelope that will
  later attest the emitted artifact, the chamber trail it lands in.
  Product owns: emit farm capacity, the 8 MB in / 16 MB out caps,
  per-seat success stats, retry guidance on `refused`.

## 4. cuni-ingest — raise one seat program to `.cuni`

- What it does: runs `cuni ingest` on one seat-language program and
  vends the raised `.cuni` source.
- Endpoint: `POST /api/x402/cuni/ingest?from=<ext>` with JSON body
  `{"data": "<base64 of prog.<ext>>"}`; `?from=` is required, is
  lowercased server-side, and must then match `[a-z0-9]+`.
- Price: 25c per call (`cuni,ingest,25` in the sponsors catalog).
- Proof the buyer gets: `{in_bytes, out_bytes, sha256_in, sha256_out,
  from, payload_b64}` — or `{refused: True, from, in_bytes, sha256_in,
  reason}` when ingest rejects the input.
- Stays in ArN/ArP: the `.cuni` canon the output must satisfy (the
  check gate re-verifies it), the receipt/envelope binding, the
  evidence pack that records the run.
  Product owns: ingest availability per source ext, input validation
  UX, the 8 MB in cap and 120 s run cap. Note: unlike emit, the
  current server ingest path does not enforce the 16 MB out cap
  (`run_product` ingest branch in `rider-x402/server.py`); do not
  promise it until the server does.

## What the products never sell

The protocol (`cuni_protocol.py`: 12 existing + 25 new actions, verdict
required, no floats, `_canon_safe`), the envelope
(`cuni-audit-envelope/1`: canonical JSON, seat-signed inner +
issuer-signed outer, offline verify, per-line tamper detection), and
the evidence pack format (`Agent-Rider-Network/evidence/`). A buyer gets
receipts *in* that format, verifiable with the public offline verifier
(`examples/verify_offline.py` in this folder, golden receipt in
`golden/`). Any product-local "improvement" to the format is a protocol
upgrade through ArN (`protocol.upgraded` action), never a fork.
