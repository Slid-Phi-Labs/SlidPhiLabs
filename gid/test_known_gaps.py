#!/usr/bin/env python3
"""Tests for gid known-gaps feed."""
from __future__ import annotations

import importlib.util
import tempfile
import unittest
from pathlib import Path

_HERE = Path(__file__).resolve().parent
_SPEC = importlib.util.spec_from_file_location("gid_runner", _HERE / "gid.py")
G = importlib.util.module_from_spec(_SPEC)
assert _SPEC and _SPEC.loader
_SPEC.loader.exec_module(G)


class KnownGapsLoad(unittest.TestCase):
    def test_load_skips_blank_and_comments(self):
        with tempfile.TemporaryDirectory() as td:
            path = Path(td) / "known-gaps.jsonl"
            path.write_text(
                "# comment\n\n"
                '{"id":"a","product":"site","file":"x","check":"absent","pattern":"Z"}\n'
                "not-json\n"
                '{"id":"b","product":"rider","file":"y","check":"present","pattern":"Q"}\n',
                encoding="utf-8",
            )
            rows = G.load_known_gaps(path)
            self.assertEqual([r["id"] for r in rows], ["a", "b"])
            self.assertEqual(len(G.known_gaps_for("site", rows)), 1)


class KnownGapsEvalFix(unittest.TestCase):
    def test_absent_present_and_safe_replace(self):
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            f = root / "docs" / "site" / "llms.txt"
            f.parent.mkdir(parents=True)
            f.write_text("once per IP\nBuy seat rider-solo only\n", encoding="utf-8")
            absent = {
                "id": "no-ip",
                "product": "site",
                "file": "docs/site/llms.txt",
                "check": "regex_absent",
                "pattern": r"once per IP(?!_)",
                "safe": True,
                "fix": {
                    "replaces": [
                        {"find": "once per IP address", "replace": "once per address"},
                        {"find": "once per IP", "replace": "once per address"},
                    ]
                },
            }
            present = {
                "id": "need-psi",
                "product": "site",
                "file": "docs/site/llms.txt",
                "check": "present",
                "pattern": "psi-meter",
                "safe": False,
            }
            self.assertFalse(G.eval_known_gap(root, absent))
            msg = G.fix_known_gap(root, absent)
            self.assertIn("replaced 1x", msg or "")
            self.assertTrue(G.eval_known_gap(root, absent))
            self.assertFalse(G.eval_known_gap(root, present))
            self.assertIsNone(G.fix_known_gap(root, present))

    def test_apply_known_gaps_penalty_ids(self):
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            f = root / "docs" / "site" / "x.txt"
            f.parent.mkdir(parents=True)
            f.write_text("bad token\n", encoding="utf-8")
            catalog = [
                {
                    "id": "tok",
                    "product": "site",
                    "file": "docs/site/x.txt",
                    "check": "absent",
                    "pattern": "bad token",
                    "safe": True,
                    "fix": {"find": "bad token", "replace": "good token"},
                }
            ]
            open_ids, fixes = G.apply_known_gaps(
                root, "site", apply_fixes=True, catalog=catalog
            )
            self.assertEqual(open_ids, [])
            self.assertTrue(any("KG:tok" in x for x in fixes))
            self.assertEqual(f.read_text(encoding="utf-8"), "good token\n")


class KnownGapsRepoSeed(unittest.TestCase):
    def test_seed_file_parses_and_site_entries_pass_on_main_tree(self):
        rows = G.load_known_gaps()
        self.assertGreaterEqual(len(rows), 5)
        site = G.known_gaps_for("site", rows)
        self.assertTrue(site)
        root = G.DEFAULT_ROOT
        # Current tree should already satisfy the re-walk seeds.
        open_ids, _ = G.apply_known_gaps(
            root, "site", apply_fixes=False, catalog=site
        )
        self.assertEqual(
            open_ids, [],
            msg=f"seed gaps still open on tree: {open_ids}",
        )


if __name__ == "__main__":
    unittest.main()
