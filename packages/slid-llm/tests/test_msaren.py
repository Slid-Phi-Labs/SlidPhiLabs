"""MSAREN picks the lowest residual and leaves a one-option set alone."""

from __future__ import annotations

import unittest

from slid_llm.msaren import (
    LockError,
    binding,
    decide,
    decision_record,
    lock_row,
    locked_line,
    prove,
    public,
    release,
)

OPTIONS = [
    {"id": "hold", "label": "hold the box"},
    {"id": "ship", "label": "ship the proof"},
    {"id": "wait", "label": "wait one beat"},
]


class MsarenTests(unittest.TestCase):
    def test_one_option_is_not_a_decision(self):
        out = decide([OPTIONS[0]])
        self.assertFalse(out["ok"])
        self.assertEqual(out["error"], "need_two_options")

    def test_local_choice_is_the_smallest_residual(self):
        out = decide(OPTIONS, use_engine=False)
        self.assertTrue(out["ok"])
        self.assertEqual(out["engine"], "local")
        residuals = {row["id"]: row["residual"] for row in out["seats"]}
        self.assertEqual(out["choice"], min(residuals, key=residuals.get))
        self.assertAlmostEqual(
            out["negation"],
            out["entropy_before"] - out["entropy_after"],
            places=6,
        )
        again = decide(OPTIONS, use_engine=False)
        self.assertEqual(again["choice"], out["choice"])
        self.assertEqual(again["negation"], out["negation"])

    def test_engine_choice_stays_inside_the_options(self):
        out = decide(OPTIONS)
        self.assertTrue(out["ok"])
        self.assertIn(out["choice"], {"hold", "ship", "wait"})
        self.assertGreaterEqual(out["negation"], 0)
        text = binding(out)
        self.assertIn(locked_line(out), text)
        self.assertIn("no other choice", text)
        shown = public(out)
        self.assertEqual(shown["choice"], out["choice"])
        self.assertNotIn("re", shown)

    def test_proof_holds_only_on_the_formula_line(self):
        out = decide(OPTIONS, use_engine=False)
        line = locked_line(out)
        held = prove(line, out)
        self.assertTrue(held["agent_holds"])
        self.assertEqual(held["said"], out["choice"])
        missed = prove("Choice: other. Negation 0.", out)
        self.assertFalse(missed["agent_holds"])
        self.assertEqual(missed["said"], "other")
        released, proof = release("I pick ship.", out)
        self.assertEqual(released, line)
        self.assertEqual(proof["released"], "lock")
        self.assertTrue(proof["result_holds"])
        self.assertFalse(proof["agent_holds"])

    def test_training_lock_refuses_a_switched_target(self):
        row = decision_record("Which release does the lattice keep?", OPTIONS, system="lab")
        pinned = lock_row(row)
        self.assertTrue(pinned["ok"])
        self.assertEqual(row["messages"][2]["content"], locked_line(decide(OPTIONS)))
        row["messages"][2]["content"] = "Choice: switched (no)."
        with self.assertRaises(LockError):
            lock_row(row)


if __name__ == "__main__":
    unittest.main()
