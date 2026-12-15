"""Corpus builder tests - offline, no GPU."""

from __future__ import annotations

import json
import tempfile
import unittest
from pathlib import Path

from slid_llm import SYSTEM_PROMPT, __version__
from slid_llm.corpus import build_records, find_repo_root, priced_lab_qas, write_corpus
from slid_llm.msaren import lock_records


class CorpusTests(unittest.TestCase):
    def test_repo_root_found(self):
        root = find_repo_root(Path(__file__))
        self.assertTrue((root / "docs" / "site" / "llms.txt").is_file())

    def test_build_includes_refuse_paths(self):
        root = find_repo_root(Path(__file__))
        rows = build_records(root)
        self.assertGreater(len(rows), 5)
        blob = json.dumps(rows)
        self.assertIn("refuse", blob.lower())
        self.assertIn("PERsiST", blob)
        self.assertIn("PSI", blob)

    def test_write_corpus_jsonl(self):
        root = find_repo_root(Path(__file__))
        with tempfile.TemporaryDirectory() as td:
            out = Path(td) / "c.jsonl"
            write_corpus(out, root)
            lines = out.read_text(encoding="utf-8").strip().splitlines()
            self.assertGreater(len(lines), 5)
            row = json.loads(lines[0])
            self.assertIn("messages", row)
            self.assertEqual(row["messages"][0]["role"], "system")

    def test_priced_qas_tokens_first(self):
        blob = json.dumps(priced_lab_qas())
        self.assertIn("7,900 tokens", blob)
        self.assertIn("79,000 tokens", blob)
        self.assertIn("19,900 tokens", blob)
        self.assertIn("99,000 tokens", blob)
        self.assertIn("89,900 tokens", blob)
        self.assertIn("25 tokens", blob)
        self.assertIn("2,000 tokens", blob)
        self.assertIn("1 token = $0.01", blob)
        self.assertIn("($79)", blob)
        self.assertIn("on sale", blob.lower())
        self.assertNotIn("$25/seat", blob)
        self.assertNotIn("not on sale", blob.lower())
        self.assertIn("spl-arn.fly.dev", blob)
        self.assertIn("SPL-ArN-pilot2026", blob)
        # x34 surface: packs, Rider, Warrant, claim, CuNi
        self.assertIn("1,000 tokens ($10)", blob)
        self.assertIn("69,000 tokens ($690)", blob)
        self.assertIn("1,200 tokens ($12)", blob)
        self.assertIn("4,900 tokens ($49)", blob)
        self.assertIn("800 tokens ($8)", blob)
        self.assertIn("slidphilabs.com/claim", blob)
        self.assertIn("CuNi", blob)
        self.assertIn("Warrant", blob)
        self.assertIn("TEACHAiD is suspended", blob)

    def test_pinned_decisions_match_the_formula(self):
        root = find_repo_root(Path(__file__))
        rows = build_records(root)
        lock = lock_records(rows)
        self.assertGreaterEqual(lock["pinned"], 3)
        self.assertIn("MSAREN decision is binding", json.dumps(rows))

    def test_built_corpus_rejects_stale_meter_and_persist(self):
        root = find_repo_root(Path(__file__))
        blob = json.dumps(build_records(root)).lower()
        self.assertNotIn("persist is not on sale", blob)
        self.assertNotIn("psi meter is $25", blob)
        self.assertIn("7,900 tokens", json.dumps(build_records(root)))

    def test_system_prompt_tokens_first(self):
        self.assertEqual(__version__, "0.2.3")
        self.assertIn("1 token = $0.01", SYSTEM_PROMPT)
        self.assertIn("7,900 tokens ($79)", SYSTEM_PROMPT)
        self.assertIn("ArN", SYSTEM_PROMPT)
        self.assertIn("CuNi", SYSTEM_PROMPT)
        self.assertIn("Rider", SYSTEM_PROMPT)
        self.assertIn("Warrant", SYSTEM_PROMPT)
        self.assertIn("slidphilabs.com/claim", SYSTEM_PROMPT)
        self.assertIn("never invent provider cache", SYSTEM_PROMPT.lower())
        self.assertIn("never dollars alone", SYSTEM_PROMPT.lower())
        self.assertIn("1,000 tokens ($10)", SYSTEM_PROMPT)
        self.assertIn("1,200 tokens ($12)", SYSTEM_PROMPT)


if __name__ == "__main__":
    unittest.main()
