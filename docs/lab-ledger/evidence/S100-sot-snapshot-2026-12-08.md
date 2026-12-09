# Session / SoT snapshot - 2026-12-08

Supersedes S099 (2026-12-07). **No EIN digits here.**

## Entity (pointers only)

| Field | Where |
|-------|--------|
| Legal | Delaware C-corp Slid Phi Labs, Inc. — incorporated 2026-11-02, DE file 10826980 |
| Public attribution | Slid Phi Labs Inc. everywhere public (NJ LLC scrubbed 2026-12-08; legal drafts/history preserved) |
| Registered agent | Legalinc Corporate Services Inc., 131 Continental Dr Ste 305, Newark DE 19713 (signed Atlas certificate Art. II) |
| EIN / UEI | DPAPI vault (`slidphi-ein`, `slidphi-uei`, `slidphi-delaware-file`) - never in git/chat |
| Contact | corey@slidphilabs.com |

Entity update: founder and LLC→Inc IP assignments e-signed 2026-12-08
by Corey Ptaszenski in all capacities; executed packet held locally at
`SlidPhiLabsInc/signed-2026-12-08/` (not in this public repo), with
SHA-256 manifest. Open items preserved in the packet: attorney/CPA
§351 review not asserted, Exhibit 2 consent checks and cash amount
remain blank. Filed certificate copy should still replace the stale
draft in `SlidPhiLabsInc/certificate-of-incorporation.md` (agent + file
number now recorded there).

## Product priority

1. ArN OS - https://spl-arn.fly.dev
2. CuNi co-lead
Else engines. (Unchanged from S099.)

## Fleet state (2026-12-08 correction pass)

- Fleet x25 executed: 25 hardening + 25 betterment passes on clean repos;
  seals in `lab-ops/FLEET-HARDENING-25.md` + `FLEET-BETTERMENT-25.md`.
- Harness integrity: betterment/hardening seal numbers now derived from
  accepted passes (dirty/duplicate/failing passes never count).
- Kagome 3x3x3 + Nature-27: private repo `ceedot-rock/kagome-3x3x3`
  (papers, AC27 benchmark, DH-SENSE/LSC/MAC-27 designs). Papers also in
  OneDrive (hash-verified); Google Drive copy blocked on Drive-app
  sign-in (no volume mounted as of this snapshot).
- Dirty core (10 repos) landed in this correction pass or explicitly
  listed as remaining in the fleet seals; no silent bulk-adds.

## Live probe

Not re-probed this pulse — see S099 table; ollama tunnel was 530 there
and no always-on claim is made here.
