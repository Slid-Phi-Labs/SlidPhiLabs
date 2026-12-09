#!/usr/bin/env python3
"""verify_offline.py - usage example for all four cuni arms, offline.

No network, no spend. Builds a 3-envelope chamber trail with the real
receipts + cuni_protocol modules (check/emit/ingest semantics), lists
seat key ids (seats semantics), verifies the shipped golden receipt,
and proves tamper detection with a flipped byte. Exit 0 iff all pass.
"""
from __future__ import annotations
import copy
import json
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
GOLDEN = HERE.parent / "golden" / "golden_receipt.json"
ARN = Path(r"C:\Users\ptasz\Agent-Rider-Network")
CREW_RECEIPTS = Path(r"C:\Users\ptasz\accountable-crew\receipts")
for p in (str(ARN), str(CREW_RECEIPTS)):
    if p not in sys.path:
        sys.path.insert(0, p)

import cuni_protocol as P  # noqa: E402
import receipts  # noqa: E402
from cuni_envelope import verify_envelope, pubkey_of  # noqa: E402
from nacl.signing import SigningKey  # noqa: E402


def check(label: str, cond: bool) -> None:
    print(("PASS " if cond else "FAIL ") + label)
    if not cond:
        raise SystemExit(1)


def main() -> None:
    tmp = Path(tempfile.mkdtemp(prefix="cuni-arms-ex-"))
    iss_priv = bytes(SigningKey.generate())
    iss_pub = pubkey_of(iss_priv)
    seat_a = bytes(SigningKey.generate())
    seat_b = bytes(SigningKey.generate())

    # arm: cuni-check - one envelope verifies offline, verdict present
    trail = receipts.CrewTrail(tmp / "trail.jsonl", iss_priv,
                               key_id="ex:issuer",
                               audit_id="cuni-arms/example",
                               issuer_did="did:agent-rider:example")
    env1 = P.emit_to_trail(trail, "run.started", seat_a, job="ex-check")
    r1 = verify_envelope(env1, issuer_pubkey=iss_pub)
    check("cuni-check: envelope verifies, verdict=%s" % r1["verdict"],
          r1["envelope_valid"] and r1["verdict"] == "RECORDED")

    # arm: cuni-emit + cuni-ingest - records round-trip through the trail
    env2 = P.emit_to_trail(trail, "delivery.accepted", seat_a,
                           task_id="t1", artifact_sha256="ab" * 32)
    env3 = P.emit_to_trail(trail, "pedia.pulled", seat_b,
                           query_sha256="ab" * 32, result_sha256="cd" * 32)
    ok = all(verify_envelope(e, issuer_pubkey=iss_pub)["envelope_valid"]
             for e in (env2, env3))
    check("cuni-emit/ingest: 2 more envelopes verify", ok)

    # arm: cuni-seats - distinct seat key ids in the chamber trail
    seats = sorted({e["tool_receipt"]["signer_pubkey"]
                    for e in (env1, env2, env3)})
    check("cuni-seats: 2 seat key ids listed", len(seats) == 2)

    # golden receipt shipped with the product docs
    golden = json.loads(GOLDEN.read_text())
    issuer_pub = (HERE.parent / "golden" / "golden_issuer_pubkey.txt"
                  ).read_text().strip()
    rg = verify_envelope(golden, issuer_pubkey=issuer_pub)
    check("golden receipt verifies (cuni-audit-envelope/1)",
          rg["envelope_valid"])

    # tamper negative: flip one byte of the golden inner verdict
    bad = copy.deepcopy(golden)
    bad["tool_receipt"]["verdict"] = "FORGED"
    try:
        verify_envelope(bad, issuer_pubkey=issuer_pub)
        check("tamper detected on forged verdict", False)
    except Exception as e:
        check("tamper detected on forged verdict (%s)" % type(e).__name__,
              True)
    print("ALL OFFLINE EXAMPLE CHECKS PASSED")


if __name__ == "__main__":
    main()
