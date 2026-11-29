#!/usr/bin/env python3
"""test_wrapper_edges.py — offline edge tests for the cuni arm wrappers.

Cycles 041-060 (Track Cuni Products). No network, no spend.
Pins: wrapper price/endpoint constants vs manifests; manifest proof
fields vs the server return keys read from rider-x402/server.py
run_product (check/seats/emit/ingest branches); clean one-line errors
(no tracebacks) for missing files, malformed receipts, forged and
wrong-pubkey receipts; the 8 MB input cap; emit target hygiene
(no query injection); ingest ext handling (explicit --from alias,
uppercase lowercased like the server); golden receipt shape; and the
arms/PRODUCT-PLAN pointer wording those checks depend on.
"""
import json
import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
ARMS = Path(r"C:\Users\ptasz\Agent-Rider-Network\arms")
GOLDEN = HERE / "golden" / "golden_receipt.json"
GOLDEN_PUB = HERE / "golden" / "golden_issuer_pubkey.txt"

WRAPPERS = {
    "cuni-check": "cuni_check.py",
    "cuni-seats": "cuni_seats.py",
    "cuni-emit": "cuni_emit.py",
    "cuni-ingest": "cuni_ingest.py",
}
# Server return keys, read from rider-x402/server.py run_product
# (check ~803, seats ~786, emit ~842, ingest ~873; refusals ~832/~866).
SERVER_FIELDS = {
    "cuni-check": {"in_bytes", "sha256_in", "seats_run", "seat_count",
                   "exactness_pass", "gated_langs", "harness_tail"},
    "cuni-seats": {"seat_count", "sample", "note"},
    "cuni-emit": {"in_bytes", "out_bytes", "sha256_in", "sha256_out",
                  "target", "ext", "payload_b64"},
    "cuni-ingest": {"in_bytes", "out_bytes", "sha256_in", "sha256_out",
                    "from", "payload_b64"},
}
SERVER_REFUSAL = {
    "cuni-emit": {"refused", "target", "in_bytes", "sha256_in", "reason"},
    "cuni-ingest": {"refused", "from", "in_bytes", "sha256_in", "reason"},
}


def run(wrapper, *args):
    return subprocess.run([sys.executable, str(ARMS / wrapper), *args],
                          capture_output=True, text=True, timeout=60)


class ConstantDriftTest(unittest.TestCase):
    def test_wrapper_constants_match_manifests(self):
        for arm, wrapper in WRAPPERS.items():
            with self.subTest(arm=arm):
                m = json.loads((ARMS / f"{arm}.json").read_text())
                src = (ARMS / wrapper).read_text()
                self.assertEqual(int(re.search(r"PRICE_CENTS = (\d+)",
                                               src).group(1)),
                                 m["price_cents"])
                endpoint = re.search(r'ENDPOINT = "([^"]+)"', src).group(1)
                self.assertTrue(
                    m["calls_endpoint"].endswith(endpoint) or
                    endpoint in m["calls_endpoint"],
                    (endpoint, m["calls_endpoint"]))
                self.assertEqual(set(m["buyer_proof"]["fields"]),
                                 SERVER_FIELDS[arm])
                if arm in SERVER_REFUSAL:
                    self.assertEqual(
                        set(m["buyer_proof"]["refusal_shape"]["fields"]),
                        SERVER_REFUSAL[arm])


class CleanErrorTest(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="cuni-edges-"))
        self.pub = GOLDEN_PUB.read_text().strip()
        self.small = self.tmp / "prog.cuni"
        self.small.write_bytes(b"demo")
        self.big = self.tmp / "big.cuni"
        with open(self.big, "wb") as f:
            f.seek(8 * 1024 * 1024)
            f.write(b"x")  # 8 MiB + 1 byte, sparse
        self.bad = self.tmp / "bad.json"
        self.bad.write_text("{not json")
        forged = json.loads(GOLDEN.read_text())
        forged["tool_receipt"]["verdict"] = "FORGED"
        self.forged = self.tmp / "forged.json"
        self.forged.write_text(json.dumps(forged))

    def assert_clean_fail(self, r, needle):
        self.assertEqual(r.returncode, 1, r.stdout + r.stderr)
        self.assertNotIn("Traceback", r.stderr)
        self.assertIn(needle, r.stderr)

    def test_missing_input_file_is_clean(self):
        for w in ("cuni_check.py", "cuni_emit.py", "cuni_ingest.py"):
            with self.subTest(wrapper=w):
                self.assert_clean_fail(
                    run(w, "--show-request", "--file",
                        str(self.tmp / "missing.cuni")),
                    "cannot read --file")

    def test_over_cap_is_clean(self):
        self.assert_clean_fail(
            run("cuni_check.py", "--show-request", "--file", str(self.big)),
            "input exceeds 8 MB cap")

    def test_bad_receipts_are_clean(self):
        cases = [(str(self.bad), self.pub, "not valid JSON"),
                 (str(self.forged), self.pub, "offline verify failed"),
                 (str(GOLDEN), "00" * 32, "offline verify failed"),
                 (str(self.tmp / "missing.json"), self.pub,
                  "cannot read receipt")]
        for w in WRAPPERS.values():
            for path, pub, needle in cases:
                with self.subTest(wrapper=w, needle=needle):
                    self.assert_clean_fail(
                        run(w, "--offline-verify", path,
                            "--issuer-pubkey", pub), needle)


class ParamHygieneTest(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="cuni-params-"))
        self.small = self.tmp / "prog.cuni"
        self.small.write_bytes(b"demo")

    def test_emit_rejects_query_injection_and_empty(self):
        for target in ("", "rs&admin=1", "rs py", "?target=rs"):
            with self.subTest(target=target):
                r = run("cuni_emit.py", "--show-request", "--file",
                        str(self.small), "--target", target)
                self.assertEqual(r.returncode, 1, r.stdout)
                self.assertIn("must be one seat id", r.stderr)

    def test_emit_strips_target_like_server(self):
        r = run("cuni_emit.py", "--show-request", "--file",
                str(self.small), "--target", " rs ")
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertIn("?target=rs", json.loads(r.stdout)["url"])

    def test_ingest_from_alias_and_uppercase(self):
        for flag, value in (("--from", "py"), ("--from-ext", "PY")):
            with self.subTest(flag=flag, value=value):
                r = run("cuni_ingest.py", "--show-request", "--file",
                        str(self.small), flag, value)
                self.assertEqual(r.returncode, 0, r.stderr)
                self.assertIn("?from=py", json.loads(r.stdout)["url"])

    def test_ingest_rejects_bad_ext(self):
        for value in ("", "p.y", "../py"):
            with self.subTest(value=value):
                r = run("cuni_ingest.py", "--show-request", "--file",
                        str(self.small), "--from-ext", value)
                self.assertEqual(r.returncode, 1, r.stdout)
                self.assertIn("must match [a-z0-9]+", r.stderr)


class PointerWordingTest(unittest.TestCase):
    def test_golden_shape(self):
        g = json.loads(GOLDEN.read_text())
        self.assertEqual(g["envelope_version"], "cuni-audit-envelope/1")
        self.assertEqual(g["audit_id"], "cuni-arms/golden")
        self.assertEqual(g["tool_receipt"]["verdict"], "RECORDED")
        self.assertEqual(g["tool_receipt"]["action"], "run.started")
        self.assertRegex(GOLDEN_PUB.read_text().strip(), r"^[0-9a-f]{64}$")

    def test_arms_readme_is_pointer_markdown(self):
        text = (ARMS / "README.md").read_text()
        self.assertFalse(text.startswith("#!/usr/bin/env python3"))
        self.assertIn("cuni_protocol.py", text)
        self.assertIn("never forked", text)
        for arm in WRAPPERS:
            self.assertIn(arm, text)

    def test_plan_seats_wording_matches_server(self):
        plan = (HERE / "PRODUCT-PLAN.md").read_text()
        self.assertNotIn("id, name, and file extension per seat", plan)
        self.assertIn("first 12 seat", plan)
        self.assertNotIn("[Cuni Exactness Protocol](../..)", plan)
        self.assertNotIn("first 500 bytes of tool stderr", plan)


if __name__ == "__main__":
    unittest.main()
