# Recovery — agent-rider-quickstart

Dated: 2026-11-29T01:25Z. SUE-ATTACK Wave B.

## Restart / rollback

1. Stop the process or worker serving **agent-rider-quickstart**.
2. Restore last known-good config / record (HQ: settings JSON; mesh: peek before recv; packages: prior release tag).
3. Restart and re-run the wired test suite or doctor.

## Idempotency

Safe to retry read paths. Mutate paths should 409/reuse or refuse duplicate side effects (document per surface).

## Drain vs peek (mesh)

If this product uses PSI interlink: **peek/pending never steal**; only interactive 
ecv advances cursors.
