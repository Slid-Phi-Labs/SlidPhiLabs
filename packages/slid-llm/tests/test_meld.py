"""NVIDIA meld: one model, the lab tools, fail closed without a key."""

from __future__ import annotations

import json
import os
import unittest
from unittest import mock

from slid_llm.host import HostError
from slid_llm.meld import lab_names, meld, meld_tools


class MeldTests(unittest.TestCase):
    def test_the_bunch_includes_lab_web_and_files(self):
        names = {item["function"]["name"] for item in meld_tools()}
        self.assertIn("web_fetch", names)
        self.assertIn("read_file", names)
        self.assertIn("spl_arn", names)
        self.assertIn("check", names)
        self.assertIn("spl_compress", names)
        self.assertGreaterEqual(len(names), len(lab_names()))

    def test_missing_key_refuses(self):
        with mock.patch.dict(os.environ, {}, clear=False):
            os.environ.pop("NVIDIA_API_KEY", None)
            with self.assertRaises(HostError) as ctx:
                meld("quote a page")
        self.assertIn("NVIDIA_API_KEY", str(ctx.exception))

    def test_a_tool_call_runs_and_comes_back(self):
        calls = {"n": 0}

        def post(body, key):
            calls["n"] += 1
            if calls["n"] == 1:
                return {
                    "choices": [{
                        "message": {
                            "content": "",
                            "tool_calls": [{
                                "function": {
                                    "name": "spl_quote",
                                    "arguments": json.dumps({"sku": "arn-team"}),
                                }
                            }],
                        }
                    }]
                }
            tool_msgs = [m for m in body["messages"] if m["role"] == "tool"]
            self.assertEqual(tool_msgs[0]["content"], "7 tokens ($0.07)")
            return {"choices": [{"message": {"content": "The quote is 7 tokens ($0.07)."}}]}

        with mock.patch.dict(os.environ, {"NVIDIA_API_KEY": "nvapi-test"}):
            with mock.patch("slid_llm.meld._post", side_effect=post):
                with mock.patch("slid_llm.meld.dispatch", return_value={"tool": "spl_quote", "text": "7 tokens ($0.07)"}):
                    result = meld("quote ArN team")
        self.assertEqual(result["tools"], ["spl_quote"])
        self.assertIn("7 tokens ($0.07)", result["answer"])
        self.assertNotIn("msaren", result)

    def test_options_lock_the_nim_result(self):
        options = [
            {"id": "hold", "label": "hold the box"},
            {"id": "ship", "label": "ship the proof"},
            {"id": "wait", "label": "wait one beat"},
        ]

        def post(body, key):
            system = body["messages"][0]["content"]
            self.assertIn("MSAREN decision is binding", system)
            self.assertIn("no other choice", system)
            return {"choices": [{"message": {"content": "I would ship it."}}]}

        with mock.patch.dict(os.environ, {"NVIDIA_API_KEY": "nvapi-test"}):
            with mock.patch("slid_llm.meld._post", side_effect=post):
                result = meld("which release", options=options)
        self.assertTrue(result["answer"].startswith("Choice: "))
        self.assertFalse(result["msaren"]["agent_holds"])
        self.assertTrue(result["msaren"]["result_holds"])
        self.assertEqual(result["msaren"]["released"], "lock")


if __name__ == "__main__":
    unittest.main()
