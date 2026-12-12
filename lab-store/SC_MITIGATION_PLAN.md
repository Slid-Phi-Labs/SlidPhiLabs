# TRACK 4 - Inference side-channel mitigation plan

Serving under test: [lab-store/server.py](/C:/Users/ptasz/SlidPhiLabs/lab-store/server.py)
(plain `BaseHTTPRequestHandler` + `ThreadingHTTPServer`; verified by reading
the file - no padding, batching, or timing guards).

## Threat model (what plain serving leaks)

| # | Channel | Where in server.py | Signal |
|---|---------|--------------------|--------|
| 1 | Response latency ~ input size | `do_check` / `do_gate` / `do_chain` shell out to `cuni` per request; `_send` replies immediately | TTFB reveals source length / seat count |
| 2 | Response size | `_send` sets exact `Content-Length`; receipts embed variable `stdout`/`artifact` | Body size reveals pass/fail path, artifact size |
| 3 | Error-path timing | Refuse paths return early (missing source, bad base64, hash mismatch) without doing the work | Fast 400/422 vs slow 200 distinguishes valid from invalid inputs |
| 4 | Deposit oracle | `deposit_get` 404 vs 200 + `deposit_put` hash-mismatch refuse | Presence/content probing of stored blobs |
| 5 | Concurrency contention | `ThreadingHTTPServer`, single-threaded `cuni` runs | Load timing reveals co-tenant activity |

## Mitigations and knobs

| Guard | Knob | What it costs |
|-------|------|---------------|
| Fixed-window timing gate (`gate_to_quantum`) | `quantum_s` (e.g. 0.050-0.200) | Adds up to one quantum of P50 latency; tail unchanged |
| Bounded timing noise (`add_jitter`) | `cap_s` (e.g. 0.010-0.050) | Small mean-latency tax; weak alone, pairs with gating |
| Response-size padding (`pad_body`, block 512) | `block` bytes | Up to `block` bytes extra bandwidth per reply |
| Micro-batching (`MicroBatcher`) | `batch_size`, `batch_window_s`, `pad_to_full` | Up to `batch_window_s` added latency; `pad_to_full` wastes compute on padding slots |
| Constant-time compare (`constant_time_equal`) | none (always on) | Negligible; use for every hash/token check |

Recommended starting point: `quantum_s=0.05`, `cap_s=0.01`, `block=512`,
`batch_size=8`, `batch_window_s=0.05`, `pad_to_full=True` for the
deposit/hash paths, `False` for heavy `cuni` verbs (padding full compute
there is too expensive - gate + batch instead).

## What each guard does NOT fix

- Gating hides timing, not size: pair with `pad_body`.
- Padding hides size, not timing: pair with the gate.
- Batching hides per-request shape but adds queueing latency and a
  batch-membership signal under load; keep windows short.
- None of these fix the deposit oracle's 404-vs-200 *status* signal -
  that needs a product decision (uniform 200 with empty body vs
  authenticated reads), flagged as a follow-up, not implemented here.

## Paid-infra tracks (NO spend - exact ask)

No paid infra is needed for these guards (pure stdlib, no deps). If the
project later wants *validation* under realistic load, the ask is: one
Fly.io or Runpod box for a load-test weekend running the harness at
concurrency 50-200 - estimate $10-$30 one-off. NOT purchased; needs an
explicit spend approval first.

## Verification

Run `python test_sc_mitigations.py` in `lab-store/` - unit tests for every
guard plus a before/after harness asserting the guarded slope and spread
collapse vs plain serving. Reference: [sc_mitigations.py](/C:/Users/ptasz/SlidPhiLabs/lab-store/sc_mitigations.py).
