"""Abuse limits: per visitor, per day, and the daily model budget."""

from __future__ import annotations

import unittest

from slid_llm.limits import Limits


class Clock:
    def __init__(self, now: float = 86400.0 * 100) -> None:
        self.now = now

    def __call__(self) -> float:
        return self.now


class LimitTests(unittest.TestCase):
    def test_per_visitor_minute_limit_then_recovers(self):
        clock = Clock()
        limits = Limits(per_ip_minute=3, per_ip_day=100, clock=clock)
        for _ in range(3):
            self.assertTrue(limits.check_visitor("1.2.3.4").ok)
        verdict = limits.check_visitor("1.2.3.4")
        self.assertFalse(verdict.ok)
        self.assertEqual(verdict.reason, "minute")
        self.assertGreaterEqual(verdict.retry_after, 1)
        self.assertTrue(limits.check_visitor("5.6.7.8").ok)  # someone else is unaffected
        clock.now += 61
        self.assertTrue(limits.check_visitor("1.2.3.4").ok)

    def test_per_visitor_day_limit_resets_at_midnight_utc(self):
        clock = Clock()
        limits = Limits(per_ip_minute=1000, per_ip_day=5, clock=clock)
        for _ in range(5):
            self.assertTrue(limits.check_visitor("9.9.9.9").ok)
        verdict = limits.check_visitor("9.9.9.9")
        self.assertEqual((verdict.ok, verdict.reason), (False, "daily"))
        clock.now += 86400
        self.assertTrue(limits.check_visitor("9.9.9.9").ok)

    def test_model_request_budget(self):
        limits = Limits(model_requests_per_day=2, model_tokens_per_day=10_000, clock=Clock())
        self.assertTrue(limits.reserve_model_call(100))
        self.assertTrue(limits.reserve_model_call(100))
        self.assertFalse(limits.reserve_model_call(100))

    def test_model_token_budget_and_settle(self):
        limits = Limits(model_requests_per_day=100, model_tokens_per_day=1000, clock=Clock())
        self.assertTrue(limits.reserve_model_call(600))
        self.assertFalse(limits.reserve_model_call(600))
        limits.settle_model_call(600, 100)  # the call really used 100
        self.assertTrue(limits.reserve_model_call(600))

    def test_refund_gives_the_budget_back(self):
        limits = Limits(model_requests_per_day=1, model_tokens_per_day=1000, clock=Clock())
        self.assertTrue(limits.reserve_model_call(500))
        limits.refund_model_call(500)
        self.assertTrue(limits.reserve_model_call(500))

    def test_budget_resets_next_day(self):
        clock = Clock()
        limits = Limits(model_requests_per_day=1, clock=clock)
        self.assertTrue(limits.reserve_model_call(10))
        self.assertFalse(limits.reserve_model_call(10))
        clock.now += 86400
        self.assertTrue(limits.reserve_model_call(10))

    def test_usage_reports_counters(self):
        limits = Limits(clock=Clock())
        limits.check_visitor("a")
        limits.reserve_model_call(50)
        usage = limits.usage()
        self.assertEqual(usage["visitors_today"], 1)
        self.assertEqual(usage["model_requests_today"], 1)


if __name__ == "__main__":
    unittest.main()
