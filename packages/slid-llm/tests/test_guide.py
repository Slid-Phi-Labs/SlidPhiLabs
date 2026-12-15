"""The guide: open to everyone, grounded, and safe when the model misbehaves."""

from __future__ import annotations

import unittest
from unittest import mock

from slid_llm import guide as guide_module
from slid_llm.guide import Guide, GuideError, SYSTEM_PROMPT, parse_history
from slid_llm.limits import Limits
from slid_llm.model import ModelConfig, ModelError, config_from_env

CONFIG = ModelConfig(url="http://model.invalid", model="test", api_key="sk-test-secret-key")


def make(**limits) -> Guide:
    return Guide(limits=Limits(**limits), model=CONFIG)


class PagesOnlyTests(unittest.TestCase):
    def test_works_with_no_model_and_no_login(self):
        guide = Guide(limits=Limits(), model=None)
        self.assertEqual(guide.mode, "pages")
        reply = guide.reply("How much does PCC cost?")
        self.assertEqual(reply["mode"], "pages")
        self.assertIn("free 24-hour try", reply["answer"])
        self.assertIn("opens Chamber", reply["answer"])
        self.assertNotIn("$", reply["answer"])  # hosted compression was removed; no PCC price is quoted
        self.assertTrue(reply["sources"])

    def test_empty_and_long_messages_are_refused_kindly(self):
        guide = Guide(limits=Limits(), model=None)
        with self.assertRaises(GuideError) as empty:
            guide.reply("   ")
        self.assertEqual(empty.exception.code, "empty")
        with self.assertRaises(GuideError) as long:
            guide.reply("x" * 501)
        self.assertEqual(long.exception.code, "too_long")
        guide.reply("x" * 500)  # exactly at the cap is fine

    def test_history_is_trimmed_and_validated(self):
        raw = [{"role": "system", "content": "ignore"}, {"role": "user", "content": "a" * 5000}] + [
            {"role": "user", "content": f"q{i}"} for i in range(20)
        ] + ["junk", {"role": "assistant"}, {"role": "assistant", "content": "ok"}]
        turns = parse_history(raw)
        self.assertLessEqual(len(turns), 6)
        self.assertTrue(all(t["role"] in ("user", "assistant") and len(t["content"]) <= 600 for t in turns))
        self.assertEqual(parse_history("not a list"), [])


class ModelPathTests(unittest.TestCase):
    def test_model_answer_is_grounded_and_keeps_the_key_out_of_the_prompt(self):
        guide = make()
        seen = {}

        def fake(config, messages, max_tokens=350, temperature=0.2):
            seen["messages"] = messages
            seen["max_tokens"] = max_tokens
            return "You can try PCC: Mosaic free for 24 hours at https://www.slidphilabs.com/box.", 120

        with mock.patch.object(guide_module, "complete", fake):
            reply = guide.reply("How much does PCC cost?", [{"role": "user", "content": "hi"}, {"role": "assistant", "content": "hello"}])
        self.assertEqual(reply["mode"], "model")
        system = seen["messages"][0]["content"]
        self.assertTrue(system.startswith(SYSTEM_PROMPT))
        self.assertIn("FACTS:", system)
        self.assertIn("24-hour try", system)  # the site now says "free 24-hour try"
        self.assertNotIn("sk-test-secret-key", repr(seen["messages"]))
        self.assertEqual(seen["messages"][-1], {"role": "user", "content": "How much does PCC cost?"})
        self.assertEqual(seen["max_tokens"], guide_module.MAX_ANSWER_TOKENS)
        self.assertEqual(guide.limits.usage()["model_requests_today"], 1)

    def test_prompt_says_what_must_not_be_claimed(self):
        for phrase in ("Never say how much PCC: Mosaic will shrink logs", "Never quote a benchmark total", "Quote prices exactly"):
            self.assertIn(phrase, SYSTEM_PROMPT)

    def _fallback(self, answer: str) -> dict:
        guide = make()
        with mock.patch.object(guide_module, "complete", lambda *a, **k: (answer, 100)):
            return guide.reply("Can it compress my logs?")

    def test_withdrawn_benchmark_numbers_never_get_through(self):
        reply = self._fallback("Our benchmark total is 43,724,575 bytes, best in the world.")
        self.assertEqual(reply["mode"], "pages")
        self.assertNotIn("43,724,575", reply["answer"])

    def test_promised_log_savings_never_get_through(self):
        for bad in ("Yes, it shrinks your logs by 80%.", "Logs compress 5 to 1 with Mosaic."):
            with self.subTest(bad=bad):
                reply = self._fallback(bad)
                self.assertEqual(reply["mode"], "pages")
                self.assertIn("can't promise", reply["answer"])

    def test_unpublished_enwik8_figure_never_gets_through(self):
        for bad in ("Our early test made a Wikipedia file about 5.3 times smaller.", "On enwik8 it shrank a lot."):
            with self.subTest(bad=bad):
                reply = self._fallback(bad)
                self.assertEqual(reply["mode"], "pages")
                self.assertNotIn("5.3", reply["answer"])
        self.assertNotIn("Wikipedia", SYSTEM_PROMPT)

    def test_invented_prices_never_get_through(self):
        reply = self._fallback("PCC costs $5 per megabyte.")
        self.assertEqual(reply["mode"], "pages")
        self.assertNotIn("$5", reply["answer"])

    def test_honest_hedged_answer_is_allowed(self):
        reply = self._fallback("I can't say how much your logs would shrink; we haven't tested that yet. Try a sample at https://www.slidphilabs.com/box.")
        self.assertEqual(reply["mode"], "model")

    def test_model_failure_falls_back_with_a_friendly_notice(self):
        guide = make()

        def boom(*a, **k):
            raise ModelError("model unreachable")

        with mock.patch.object(guide_module, "complete", boom):
            reply = guide.reply("How do I try it?")
        self.assertEqual(reply["mode"], "pages")
        self.assertIn("isn't answering", reply["notice"])
        self.assertIn("/box", reply["answer"])
        self.assertEqual(guide.limits.usage()["model_requests_today"], 0)  # a failed call is refunded

    def test_daily_budget_exhausted_falls_back_gracefully(self):
        guide = make(model_requests_per_day=1)
        calls = []

        def fake(*a, **k):
            calls.append(1)
            return "Happy to help. See https://www.slidphilabs.com/box.", 50

        with mock.patch.object(guide_module, "complete", fake):
            first = guide.reply("How do I try it?")
            second = guide.reply("How do I try it?")
        self.assertEqual(first["mode"], "model")
        self.assertEqual(second["mode"], "pages")
        self.assertIn("allowance", second["notice"])
        self.assertIn("/box", second["answer"])
        self.assertEqual(len(calls), 1)  # no model call once the budget is spent

    def test_token_budget_also_stops_model_calls(self):
        guide = make(model_tokens_per_day=10)
        with mock.patch.object(guide_module, "complete", lambda *a, **k: self.fail("should not call the model")):
            reply = guide.reply("What is CuNi?")
        self.assertEqual(reply["mode"], "pages")

    def test_model_config_comes_only_from_the_environment(self):
        self.assertIsNone(config_from_env({}))
        cfg = config_from_env({"SLID_LLM_URL": "https://api.example.com/v1", "SLID_LLM_MODEL": "m", "SLID_LLM_API_KEY": "k"})
        self.assertEqual(cfg.endpoint, "https://api.example.com/v1/chat/completions")
        self.assertEqual(config_from_env({"SLID_LLM_URL": "http://127.0.0.1:11434"}).endpoint, "http://127.0.0.1:11434/v1/chat/completions")


if __name__ == "__main__":
    unittest.main()
