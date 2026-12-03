"""×100 curriculum scaffold tests — offline, no GPU."""

from __future__ import annotations

import json
import tempfile
import unittest
from pathlib import Path

from slid_llm.curriculum import (
    build_pass_corpus,
    list_subjects,
    load_curriculum,
    subject_by_pass,
)


class CurriculumTests(unittest.TestCase):
    def test_hundred_subjects(self):
        cur = load_curriculum()
        self.assertEqual(cur["passes"], 100)
        self.assertEqual(len(cur["subjects"]), 100)
        ids = [s["id"] for s in cur["subjects"]]
        self.assertEqual(ids, list(range(1, 101)))
        slugs = [s["slug"] for s in cur["subjects"]]
        self.assertEqual(len(slugs), len(set(slugs)))

    def test_picking_rule_present(self):
        cur = load_curriculum()
        self.assertGreaterEqual(len(cur["picking_rule"]), 5)
        self.assertIn("tokens-peg", cur["shared_core_slugs"])

    def test_pass_one_is_honesty(self):
        s = subject_by_pass(1)
        self.assertEqual(s["slug"], "tokens-peg")
        self.assertEqual(s["family"], "honesty")

    def test_lead_arn_early(self):
        s = subject_by_pass(9)
        self.assertEqual(s["slug"], "arn-product-os")

    def test_build_pass_includes_core(self):
        with tempfile.TemporaryDirectory() as td:
            out = Path(td) / "p.jsonl"
            path, meta = build_pass_corpus(9, out)
            self.assertEqual(path, out)
            self.assertGreaterEqual(meta["records"], 4)
            blob = path.read_text(encoding="utf-8")
            self.assertIn("1 token = $0.01", blob)
            self.assertIn("ArN", blob)

    def test_list_subjects_count(self):
        self.assertEqual(len(list_subjects()), 100)


if __name__ == "__main__":
    unittest.main()
