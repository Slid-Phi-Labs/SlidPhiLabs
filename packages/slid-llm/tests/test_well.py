"""The well: quarantine, frost, echo, drawers, and the sealed desk."""

from __future__ import annotations

import unittest
from unittest import mock

from slid_llm.host import HostError, _echo, turn
from slid_llm.ide import CAP, _blank, apply_admit, apply_release, apply_turn, render
from slid_llm.tools import ToolError, read_file, web_fetch


class ToolTests(unittest.TestCase):
    def test_loopback_is_host_denied(self):
        with self.assertRaises(ToolError) as ctx:
            web_fetch("http://127.0.0.1/")
        self.assertEqual(ctx.exception.shape, "host_denied")

    def test_parent_path_is_outside(self):
        with self.assertRaises(ToolError) as ctx:
            read_file("../secrets.txt")
        self.assertEqual(ctx.exception.shape, "outside_subset")


class EchoTests(unittest.TestCase):
    def test_unread_file_is_a_mismatch(self):
        echo = _echo("Read the charter", "See CHARTER.md for the rule.", [], [])
        self.assertFalse(echo["holds"])
        self.assertIn("CHARTER.md", echo["reason"])
        self.assertIn("Read the charter", echo["mission"])


class WellTests(unittest.TestCase):
    def test_desk_renders_the_selected_instruments(self):
        html = render(_blank())
        for mark in ("id=\"well\"", "id=\"reticle\"", "id=\"witness\"", "id=\"quarantine\"", "ACNCH1", "ArN", "PSI", "CuNi"):
            self.assertIn(mark, html)

    def test_apart_halves_seal_the_desk(self):
        state = _blank()
        apply_turn(state, {"prompt": "hello", "keys_met": ""})
        self.assertIn("sealed", state["page"]["answer"].lower())
        self.assertEqual(state["witness"][-1]["kind"], "sealed")

    def test_web_text_stays_in_quarantine(self):
        state = _blank()
        result = {
            "answer": "The hash is on the margin.",
            "quarantine": [{"tool": "web_fetch", "sha256": "a" * 64, "url": "https://example.com", "text": "secret specimen"}],
            "chips": [],
            "tools": ["web_fetch"],
            "echo": {"mission": "look up the page", "holds": True, "reason": ""},
            "chain": [{"name": "you", "sig": "abcd1234"}],
            "strike": False,
        }
        state["bearer"] = "test-bearer"
        with mock.patch("slid_llm.ide.live_balance", return_value=5000), mock.patch("slid_llm.ide.turn", return_value=result):
            apply_turn(state, {"prompt": "look up the page", "keys_met": "1"})
        self.assertEqual(state["quarantine"][0]["text"], "secret specimen")
        page = render(state)
        self.assertIn("secret specimen", page)
        self.assertIn("id=\"quarantine\"", page)
        self.assertNotIn("secret specimen", state["page"]["answer"])

    def test_admit_rejects_a_foreign_span(self):
        state = _blank()
        state["quarantine"].append({"sha256": "b" * 64, "url": "https://example.com", "text": "only this", "tool": "web_fetch"})
        apply_admit(state, {"sha": "b" * 64, "span": "not in the specimen"})
        self.assertEqual(state["page"]["shape"], "outside_subset")

    def test_send_without_a_bearer_is_refused(self):
        state = _blank()
        apply_turn(state, {"prompt": "run the page", "keys_met": "1"})
        self.assertIn("account_required", state["page"]["echo"]["reason"])
        self.assertEqual(state["quote"]["schema"], "arn.gateway.quote.v1")
        self.assertGreaterEqual(state["quote"]["arn_tokens"], 7)

    def test_frost_then_release(self):
        state = _blank()
        state["spent"] = CAP
        state["bearer"] = "test-bearer"
        with mock.patch("slid_llm.ide.live_balance", return_value=5000):
            apply_turn(state, {"prompt": "again", "keys_met": "1"})
        self.assertIn("Frozen", state["page"]["answer"])
        html = render(state)
        self.assertIn("Frozen", html)
        self.assertIn('data-frost="5"', html)
        apply_release(state)
        self.assertEqual(state["spent"], 0)
        self.assertEqual(state["witness"][-1]["kind"], "release")

    def test_tool_round_keeps_web_text_out_of_the_model_stub(self):
        secret = "secret specimen text"
        calls = {"n": 0}

        class Resp:
            def __init__(self, payload):
                self.payload = payload

            def __enter__(self):
                return self

            def __exit__(self, *a):
                return False

            def read(self):
                return self.payload

        def urlopen(req, timeout=120):
            calls["n"] += 1
            raw = req.data.decode("utf-8")
            if calls["n"] == 1:
                body = (
                    '{"choices":[{"message":{"content":"","tool_calls":[{"function":{"name":"web_fetch","arguments":"{\\"url\\":\\"https://example.com\\"}"}}]}}]}'
                )
            else:
                self.assertNotIn(secret, raw)
                body = '{"choices":[{"message":{"content":"Mission noted. Hash only."}}]}'
            return Resp(body.encode("utf-8"))

        quarantined = {
            "tool": "web_fetch",
            "quarantine": True,
            "sha256": "c" * 64,
            "url": "https://example.com",
            "text": secret,
        }
        with mock.patch("slid_llm.host.urllib.request.urlopen", side_effect=urlopen):
            with mock.patch("slid_llm.host.dispatch", return_value=quarantined):
                result = turn("look it up", tools=True)
        self.assertIn("Hash only", result["answer"])
        self.assertEqual(result["quarantine"][0]["text"], secret)
        self.assertTrue(result["echo"]["holds"])


if __name__ == "__main__":
    unittest.main()
