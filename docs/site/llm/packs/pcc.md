# PCC - LLM prompt pack (live)

Lossless compression codec and research from Slid Phi Labs. Round-trip verified
2026-11-06 (compress -> decompress -> byte-identical).

## Honest benchmark note (2026-11-06, engines fixed)

| corpus | PCC | gzip -9 | xz -6 |
|---|---|---|---|
| medical 98 MB | 13.52% | 9.92% | 7.30% |
| financial 12 MB | 18.66% | 20.85% | 15.68% |
| judicial 1.86 MB | 5.92% | 10.22% | 4.81% |

PCC beats gzip on financial and judicial, loses medical, trails xz
everywhere. Pitch beating gzip on log/financial-type data (verified);
do not claim xz parity. Full table: `.acn/bench/BENCH-REPORT.md`.

Earlier the endpoint stored everything (missing engine binaries in the
deploy) - fixed: pulsar 2.5.0 + lb 1.0.1 bake into the image, both doors
verified live.

Page: https://www.slidphilabs.com/pcc - status live (verified end-to-end).
