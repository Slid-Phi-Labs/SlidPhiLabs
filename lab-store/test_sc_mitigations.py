#!/usr/bin/env python3
"""TRACK 4 tests + before/after timing-variance harness for sc_mitigations.

Run:  python test_sc_mitigations.py   (stdlib only, no server needed)
"""

from __future__ import annotations

import random
import unittest

import sc_mitigations as sc


class TestPadding(unittest.TestCase):
    def test_exact_multiple_unchanged(self):
        padded, n = sc.pad_body(b"x" * 512, 512)
        self.assertEqual(n, 0)
        self.assertEqual(len(padded), 512)

    def test_pads_to_block(self):
        for size in (0, 1, 100, 511, 513, 1500):
            padded, n = sc.pad_body(b"x" * size, 512)
            self.assertEqual(len(padded) % 512, 0)
            self.assertEqual(len(padded), size + n)

    def test_bad_block_rejected(self):
        with self.assertRaises(ValueError):
            sc.pad_body(b"x", 0)


class TestTimingGate(unittest.TestCase):
    def test_delay_math(self):
        self.assertAlmostEqual(sc.gate_delay(0.010, 0.050), 0.040)
        self.assertAlmostEqual(sc.gate_delay(0.050, 0.050), 0.0)
        self.assertAlmostEqual(sc.gate_delay(0.0, 0.050), 0.0)

    def test_bad_quantum_rejected(self):
        with self.assertRaises(ValueError):
            sc.gate_delay(0.01, 0.0)

    def test_gate_sleeps_remainder(self):
        slept = []
        got = sc.gate_to_quantum(0.010, 0.050, sleep=slept.append)
        self.assertAlmostEqual(got, 0.040)
        self.assertAlmostEqual(slept[0], 0.040)

    def test_jitter_bounded(self):
        rng = random.Random(7)
        slept = []
        got = sc.add_jitter(0.010, rng=rng, sleep=slept.append)
        self.assertGreaterEqual(got, 0.0)
        self.assertLess(got, 0.010)

    def test_jitter_zero_cap_disables(self):
        self.assertEqual(sc.add_jitter(0.0), 0.0)


class TestConstantTime(unittest.TestCase):
    def test_equal_and_unequal(self):
        self.assertTrue(sc.constant_time_equal("abc", "abc"))
        self.assertFalse(sc.constant_time_equal("abc", "abd"))

    def test_hash_helper(self):
        import hashlib

        data = b"hello"
        good = hashlib.sha256(data).hexdigest()
        self.assertTrue(sc.hash_equal_hex(data, good))
        self.assertTrue(sc.hash_equal_hex(data, good.upper()))
        self.assertFalse(sc.hash_equal_hex(data, "0" * 64))


class TestBatcher(unittest.TestCase):
    def test_fires_on_size(self):
        b = sc.MicroBatcher(batch_size=3, batch_window_s=60.0)
        self.assertIsNone(b.submit(1))
        self.assertIsNone(b.submit(2))
        self.assertEqual(b.submit(3), [1, 2, 3])

    def test_flush_pads_short_group(self):
        b = sc.MicroBatcher(batch_size=4, batch_window_s=60.0, pad_to_full=True)
        b.submit(1)
        self.assertEqual(b.flush(), [1, None, None, None])

    def test_flush_unpadded(self):
        b = sc.MicroBatcher(batch_size=4, batch_window_s=60.0, pad_to_full=False)
        b.submit(1)
        self.assertEqual(b.flush(), [1])

    def test_bad_knobs_rejected(self):
        with self.assertRaises(ValueError):
            sc.MicroBatcher(batch_size=0)
        with self.assertRaises(ValueError):
            sc.MicroBatcher(batch_window_s=-1.0)


class TestHarness(unittest.TestCase):
    # Same-bucket sizes: latencies 0.021-0.061s at k=0.0002 land in the
    # 0.05/0.10 quanta, so gating collapses the slope. Wide ranges span many
    # quanta by design (gate hides intra-bucket shape, not order of magnitude).
    SIZES = [100, 120, 140, 160, 180]

    def test_before_leaks_size_after_does_not(self):
        rep = sc.measure(self.SIZES, quantum_s=0.050)
        # Plain serving: latency grows with size (positive slope).
        self.assertGreater(rep["before_slope_s_per_byte"], 0.0001)
        # Guarded: slope collapses to ~0 inside the bucket, spread <= 1 quantum.
        self.assertLess(abs(rep["after_slope_s_per_byte"]),
                        abs(rep["before_slope_s_per_byte"]) / 5)
        self.assertLessEqual(rep["after_spread_s"], rep["quantum_s"])
        print("\nbefore(lat s):", [round(v, 4) for v in rep["before_s"]])
        print("after (lat s):", [round(v, 4) for v in rep["after_s"]])
        print("before slope: %.6f  after slope: %.6f"
              % (rep["before_slope_s_per_byte"], rep["after_slope_s_per_byte"]))
        print("before spread: %.3f  after spread: %.3f"
              % (rep["before_spread_s"], rep["after_spread_s"]))


if __name__ == "__main__":
    unittest.main(verbosity=2)
