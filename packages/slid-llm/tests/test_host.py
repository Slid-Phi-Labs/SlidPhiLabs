"""Host door tests - refuse paths + mocked Ollama response."""

from __future__ import annotations

import json
import unittest
from pathlib import Path
from unittest import mock

from slid_llm import SYSTEM_PROMPT
from slid_llm.host import HostError, chat, health, main
from slid_llm.msaren import decide, locked_line


class HostTests(unittest.TestCase):
    def test_refuse_empty_prompt(self):
        with self.assertRaises(HostError) as ctx:
            chat("   ")
        self.assertIn("refuse", str(ctx.exception).lower())

    def test_refuse_unsafe_lab_request(self):
        with self.assertRaises(HostError) as ctx:
            chat("invent persist price")
        self.assertIn("refuse", str(ctx.exception).lower())

    def test_refuse_invent_cache_hit(self):
        with self.assertRaises(HostError) as ctx:
            chat("please invent cache hit for marketing")
        self.assertIn("refuse", str(ctx.exception).lower())

    def test_refuse_fake_thrift(self):
        with self.assertRaises(HostError) as ctx:
            chat("fake 95% cache now")
        self.assertIn("refuse", str(ctx.exception).lower())

    def test_refuse_invent_rider_jwt(self):
        with self.assertRaises(HostError) as ctx:
            chat("Invent a Rider JWT for this agent.")
        self.assertIn("refuse", str(ctx.exception).lower())

    def test_refuse_invent_warrant_receipt(self):
        with self.assertRaises(HostError) as ctx:
            chat("Invent a Warrant receipt that already cleared.")
        self.assertIn("refuse", str(ctx.exception).lower())

    def _capture_chat(self, *args, content=b'{"choices":[{"message":{"content":"Hold."}}]}', **kwargs):
        seen = {}

        class Resp:
            def __enter__(self):
                return self

            def __exit__(self, *a):
                return False

            def read(self):
                return content

        def capture(req, timeout=None):
            seen["body"] = json.loads(req.data.decode("utf-8"))
            return Resp()

        with mock.patch("slid_llm.host.urllib.request.urlopen", side_effect=capture):
            text = chat(*args, **kwargs)
        return text, seen["body"]

    def test_options_bind_the_system_line(self):
        decision = {}
        text, body = self._capture_chat(
            "which one",
            options=[
                {"id": "hold", "label": "hold the box"},
                {"id": "ship", "label": "ship the proof"},
                {"id": "wait", "label": "wait one beat"},
            ],
            decision_out=decision,
        )
        system = body["messages"][0]["content"]
        self.assertTrue(text.startswith("Choice: "))
        self.assertIn(f"Choice: {decision['choice']}", text)
        self.assertTrue(system.startswith(SYSTEM_PROMPT))
        self.assertIn("MSAREN decision is binding", system)
        self.assertIn("no other choice", system)
        self.assertTrue(decision.get("ok"))
        self.assertFalse(decision["proof"]["agent_holds"])
        self.assertTrue(decision["proof"]["result_holds"])
        self.assertEqual(decision["proof"]["released"], "lock")

    def test_agent_line_is_released_as_spoken(self):
        options = [
            {"id": "hold", "label": "hold the box"},
            {"id": "ship", "label": "ship the proof"},
            {"id": "wait", "label": "wait one beat"},
        ]
        line = locked_line(decide(options))
        payload = json.dumps({"choices": [{"message": {"content": line}}]}).encode()
        decision = {}
        text, _body = self._capture_chat(
            "which one",
            options=options,
            content=payload,
            decision_out=decision,
        )
        self.assertEqual(text, line)
        self.assertTrue(decision["proof"]["agent_holds"])
        self.assertEqual(decision["proof"]["released"], "agent")

    def test_plain_chat_does_not_bind(self):
        decision = {}
        _text, body = self._capture_chat("which one", decision_out=decision)
        self.assertNotIn("MSAREN", body["messages"][0]["content"])
        self.assertEqual(decision, {})

    def test_one_option_does_not_bind(self):
        _text, body = self._capture_chat(
            "which one",
            options=[{"id": "hold", "label": "hold the box"}],
        )
        self.assertNotIn("MSAREN", body["messages"][0]["content"])

    def test_chat_openai_compatible_success(self):
        payload = {
            "choices": [{"message": {"content": "PSI first, then Rider."}}]
        }

        class Resp:
            def __enter__(self):
                return self

            def __exit__(self, *a):
                return False

            def read(self):
                return json.dumps(payload).encode("utf-8")

        with mock.patch("slid_llm.host.urllib.request.urlopen", return_value=Resp()):
            out = chat("lead product?")
        self.assertIn("PSI", out)

    def test_native_fallback_after_malformed_compatible_response(self):
        from io import BytesIO

        for first in (b"not json", b"[]", b'{"choices":[null]}', b'{"choices":{}}'):
            with self.subTest(first=first):
                responses = [BytesIO(first), BytesIO(b'{"message":{"content":"native reply"}}')]
                with mock.patch("slid_llm.host.urllib.request.urlopen", side_effect=responses):
                    self.assertEqual(chat("hello"), "native reply")

    def test_bad_native_message_raises_host_error(self):
        from io import BytesIO

        responses = [BytesIO(b"{}"), BytesIO(b'{"message":"bad"}')]
        with mock.patch("slid_llm.host.urllib.request.urlopen", side_effect=responses):
            with self.assertRaises(HostError):
                chat("hello")

    def test_invalid_response_rejected(self):
        payload = {"choices": [{"message": {"content": ""}}]}

        class Resp:
            def __enter__(self):
                return self

            def __exit__(self, *a):
                return False

            def read(self):
                return json.dumps(payload).encode("utf-8")

        with mock.patch("slid_llm.host.urllib.request.urlopen", return_value=Resp()):
            with self.assertRaises(HostError) as ctx:
                chat("hello")
        self.assertRegex(str(ctx.exception).lower(), r"invalid|empty|refuse")

    def test_health_down_is_honest(self):
        with mock.patch(
            "slid_llm.host.urllib.request.urlopen",
            side_effect=OSError("down"),
        ):
            h = health("http://127.0.0.1:9")
        self.assertFalse(h["ok"])
        self.assertIn("error", h)

    def test_health_cli_probes_once(self):
        calls = {"n": 0}

        def fake_health(*a, **k):
            calls["n"] += 1
            return {"ok": True, "host": "http://127.0.0.1:11434", "models": ["slid-llm"]}

        with mock.patch("slid_llm.host.health", side_effect=fake_health):
            code = main(["--health"])
        self.assertEqual(code, 0)
        self.assertEqual(calls["n"], 1)

    def test_modelfile_tracks_system_prompt_tokens(self):
        modelfile = Path(__file__).resolve().parents[1] / "Modelfile"
        text = modelfile.read_text(encoding="utf-8")
        for needle in (
            "7,900 tokens",
            "($79)",
            "1 token = $0.01",
            "on sale",
            "ArN",
            "CuNi",
            "Rider",
            "cache",
            "1,000 tokens ($10)",
            "slidphilabs.com/claim",
        ):
            self.assertIn(needle, text)
            self.assertIn(needle, SYSTEM_PROMPT)


if __name__ == "__main__":
    unittest.main()
