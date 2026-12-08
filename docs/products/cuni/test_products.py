#!/usr/bin/env python3
"""test_products.py - offline tests for the four cuni arm products.

No network, no spend. Covers: manifests parse + match the sponsors
catalog prices/endpoints; shared protocol still 37 actions (never
forked); golden receipt verifies offline; usage example runs green;
all four entrypoint wrappers run (--show-request + --offline-verify).
"""
import csv
import json
import subprocess
import sys
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
ARMS = Path(r"C:\Users\ptasz\Agent-Rider-Network\arms")
ARN = ARMS.parent
CREW_RECEIPTS = Path(r"C:\Users\ptasz\accountable-crew\receipts")
CATALOG = Path(r"C:\Users\ptasz\accountable-crew\sponsors\sources\catalog.csv")
GOLDEN = HERE / "golden" / "golden_receipt.json"
GOLDEN_PUB = HERE / "golden" / "golden_issuer_pubkey.txt"
sys.path.insert(0, str(ARN))
sys.path.insert(0, str(CREW_RECEIPTS))

ARMS_EXPECTED = {
    "cuni-check": ("check", 10, "cuni_check.py"),
    "cuni-seats": ("seats", 2, "cuni_seats.py"),
    "cuni-emit": ("emit", 25, "cuni_emit.py"),
    "cuni-ingest": ("ingest", 25, "cuni_ingest.py"),
}


def catalog_prices() -> dict:
    out = {}
    with open(CATALOG, newline="") as f:
        for row in csv.DictReader(f):
            out[(row["product"], row["op"])] = (int(row["price_cents"]),
                                                row["endpoint"])
    return out


class ManifestTest(unittest.TestCase):
    def test_manifests_match_catalog(self):
        cat = catalog_prices()
        for arm, (op, cents, _) in ARMS_EXPECTED.items():
            with self.subTest(arm=arm):
                m = json.loads((ARMS / f"{arm}.json").read_text())
                self.assertEqual(m["price_cents"], cents)
                self.assertEqual(m["price_cents"], cat[("cuni", op)][0])
                self.assertIn(f"/cuni/{op}", m["calls_endpoint"])
                method, _, url = m["calls_endpoint"].partition(" ")
                self.assertEqual(method, "POST")
                base, _, _q = url.partition("?")
                self.assertEqual(base, cat[("cuni", op)][1])
                if m["input"]["params"]:
                    for pname in m["input"]["params"]:
                        self.assertIn(pname, url)
                self.assertIn("never forked", m["protocol"])
                self.assertTrue((ARMS / f"{arm}.README.md").exists())

    def test_protocol_still_shared_37(self):
        import cuni_protocol as P
        self.assertEqual(len(P.ALL_ACTIONS), 37)

    def test_wrappers_show_request(self):
        for _, (_, _, wrapper) in ARMS_EXPECTED.items():
            with self.subTest(wrapper=wrapper):
                r = subprocess.run([sys.executable, str(ARMS / wrapper),
                                    "--show-request"],
                                   capture_output=True, text=True, timeout=60)
                self.assertEqual(r.returncode, 0, r.stderr)
                self.assertIn("402", r.stdout)

    def test_wrappers_offline_verify_golden(self):
        pub = GOLDEN_PUB.read_text().strip()
        for _, (_, _, wrapper) in ARMS_EXPECTED.items():
            with self.subTest(wrapper=wrapper):
                r = subprocess.run(
                    [sys.executable, str(ARMS / wrapper), "--offline-verify",
                     str(GOLDEN), "--issuer-pubkey", pub],
                    capture_output=True, text=True, timeout=60)
                self.assertEqual(r.returncode, 0, r.stderr)

    def test_golden_receipt_verifies(self):
        from cuni_envelope import verify_envelope
        env = json.loads(GOLDEN.read_text())
        self.assertEqual(env["envelope_version"], "cuni-audit-envelope/1")
        res = verify_envelope(env,
                              issuer_pubkey=GOLDEN_PUB.read_text().strip())
        self.assertTrue(res["envelope_valid"])

    def test_example_runs_green(self):
        r = subprocess.run(
            [sys.executable, str(HERE / "examples" / "verify_offline.py")],
            capture_output=True, text=True, timeout=120)
        self.assertEqual(r.returncode, 0, r.stderr + r.stdout)
        self.assertIn("ALL OFFLINE EXAMPLE CHECKS PASSED", r.stdout)


if __name__ == "__main__":
    unittest.main()
