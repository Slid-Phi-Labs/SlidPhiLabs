#!/usr/bin/env python3
"""Harness unit tests with fake runners. No network, no real suites."""
import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import e2e  # noqa: E402


def _fake_ok(cmd, cwd, timeout):
    return 0, "all green", 12, None


def _fake_fail(cmd, cwd, timeout):
    return 1, "1 failed: boom", 9, None


def _fake_timeout(cmd, cwd, timeout):
    return None, "", timeout * 1000, f"timeout after {timeout}s"


def _fake_synth_ok():
    return True, {"emitted": 8, "clean_ok": [True] * 8,
                  "tampered_line": 2, "tamper_caught": True}


class FakeRunnerTests(unittest.TestCase):
    def _run(self, runner, synth=_fake_synth_ok, journey="E-1"):
        with tempfile.TemporaryDirectory() as tmp:
            row = e2e.run_journeys(selected=journey, runner=runner,
                                   synthetic=synth,
                                   evidence_dir=Path(tmp) / "ev")
            ev = (Path(tmp) / "ev" / "E-1.txt")
            return row, (ev.read_text() if ev.exists() else "")

    def test_pass_fixture(self):
        row, ev = self._run(_fake_ok)
        c = row["checks"][0]
        self.assertEqual(c["status"], "PASS")
        self.assertEqual(c["points"], c["max"])
        self.assertEqual(c["evidence_kind"], "measured")
        self.assertEqual(c["duration_ms"], 12)
        self.assertEqual(row["score"], 100)
        self.assertEqual(row["gate"], "PASS")
        self.assertIn("all green", ev)

    def test_fail_fixture(self):
        row, ev = self._run(_fake_fail)
        c = row["checks"][0]
        self.assertEqual(c["status"], "FAIL")       # E-1 is critical
        self.assertEqual(c["points"], 0)
        self.assertEqual(row["gate"], "FAIL")
        self.assertIn("boom", ev)                   # failure kept verbatim

    def test_unverified_fixture_on_timeout(self):
        row, _ = self._run(_fake_timeout)
        c = row["checks"][0]
        self.assertEqual(c["status"], "UNVERIFIED")
        self.assertEqual(c["evidence_kind"], "unavailable")
        self.assertEqual(row["verified"], 0)
        self.assertEqual(row["gate"], "FAIL")       # critical UNVERIFIED

    def test_synthetic_pass_and_fail(self):
        row, _ = self._run(_fake_ok, journey="E-6")
        self.assertEqual(row["checks"][0]["status"], "PASS")
        row, _ = self._run(_fake_ok, synth=lambda: (False, {}), journey="E-6")
        self.assertEqual(row["checks"][0]["status"], "FAIL")

    def test_synthetic_error_is_unverified(self):
        def boom():
            raise ImportError("no receipts module")
        row, _ = self._run(_fake_ok, synth=boom, journey="E-6")
        self.assertEqual(row["checks"][0]["status"], "UNVERIFIED")


class FixtureFileTests(unittest.TestCase):
    def test_fixtures_parse_and_match_statuses(self):
        fx = Path(__file__).resolve().parent / "fixtures"
        cases = json.loads((fx / "runner-cases.json").read_text())
        seen = {c["expect_status"] for c in cases}
        self.assertEqual(seen, {"PASS", "FAIL", "UNVERIFIED"})
        runners = {"ok": _fake_ok, "fail": _fake_fail, "timeout": _fake_timeout}
        for case in cases:
            with tempfile.TemporaryDirectory() as tmp:
                row = e2e.run_journeys(
                    selected=case["journey"], runner=runners[case["runner"]],
                    synthetic=_fake_synth_ok, evidence_dir=Path(tmp))
            self.assertEqual(row["checks"][0]["status"],
                             case["expect_status"], case)


class GateAndHelperTests(unittest.TestCase):
    def test_points_sum_to_100(self):
        self.assertEqual(sum(j["points"] for j in e2e.journeys()), 100)
        self.assertTrue(any(j["critical"] for j in e2e.journeys()))

    def test_score_checks_gates(self):
        mk = lambda st, pts, crit: {"status": st, "points": pts,
                                    "critical": crit}
        self.assertEqual(e2e.score_checks([mk("PASS", 100, True)])[1], "PASS")
        self.assertEqual(e2e.score_checks([mk("FAIL", 0, True)])[1], "FAIL")
        self.assertEqual(e2e.score_checks([mk("PASS", 60, True),
                                           mk("UNVERIFIED", 0, False)])[1],
                         "WARN")

    def test_tamper_line_changes_exactly_one_line(self):
        lines = ['{"a": 1}', '{"seq": 2, "v": "x9"}', '{"b": 3}']
        out = e2e.tamper_line(lines, 1)
        self.assertEqual(out[0], lines[0])
        self.assertEqual(out[2], lines[2])
        self.assertNotEqual(out[1], lines[1])
        self.assertEqual(sum(a != b for a, b in zip(out[1], lines[1])), 1)

    def test_redact_strips_secret_shapes(self):
        self.assertNotIn("sk_live_abc123", e2e.redact("k=sk_live_abc123"))
        self.assertNotIn("hunter2", e2e.redact("password=hunter2"))

    def test_write_standings_inside_fence_only(self):
        with tempfile.TemporaryDirectory() as tmp:
            row = e2e.run_journeys(selected="E-6", runner=_fake_ok,
                                   synthetic=_fake_synth_ok,
                                   evidence_dir=Path(tmp) / "ev")
            e2e.write_standings(row, fence=Path(tmp))
            rows = (Path(tmp) / "e2e-standings.jsonl").read_text().splitlines()
            self.assertEqual(len(rows), 1)
            saved = json.loads(rows[0])
            for key in ("product", "rubric", "score", "gate", "verified",
                        "total_checks", "checks", "run_at", "checker"):
                self.assertIn(key, saved)
            self.assertIn("BLOCKED-BY-GATE",
                          (Path(tmp) / "E2E-STANDINGS.md").read_text())

    def test_usage_error_exit_2(self):
        self.assertEqual(e2e.main(["--journey", "E-99"]), 2)


if __name__ == "__main__":
    unittest.main()
