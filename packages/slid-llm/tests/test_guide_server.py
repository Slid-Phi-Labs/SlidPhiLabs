"""The web server: no login anywhere on the chat path, limits enforced, admin route protected."""

from __future__ import annotations

import json
import threading
import unittest
import urllib.error
import urllib.request
from http.server import ThreadingHTTPServer

from slid_llm.guide import Guide
from slid_llm.limits import Limits
from slid_llm.server import client_ip, make_handler


class Running:
    def __init__(self, guide: Guide, admin: str = "") -> None:
        self.server = ThreadingHTTPServer(("127.0.0.1", 0), make_handler(guide, admin))
        self.server.daemon_threads = True
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)

    def __enter__(self):
        self.thread.start()
        self.base = f"http://127.0.0.1:{self.server.server_address[1]}"
        return self

    def __exit__(self, *exc):
        self.server.shutdown()
        self.server.server_close()

    def call(self, path: str, data=None, headers=None, raw: bytes | None = None):
        body = raw if raw is not None else (json.dumps(data).encode() if data is not None else None)
        req = urllib.request.Request(self.base + path, data=body, headers=headers or {"Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(req, timeout=5) as resp:
                return resp.status, dict(resp.headers), resp.read()
        except urllib.error.HTTPError as exc:
            return exc.code, dict(exc.headers), exc.read()


def pages_guide(**limits) -> Guide:
    return Guide(limits=Limits(**limits), model=None)


class ServerTests(unittest.TestCase):
    def test_chat_needs_no_login_token_or_cookie(self):
        with Running(pages_guide()) as srv:
            status, _, body = srv.call("/api/chat", {"message": "What does Slid Phi Labs do?"}, {"Content-Type": "application/json"})
        self.assertEqual(status, 200)
        data = json.loads(body)
        self.assertIn("PCC: Mosaic", data["answer"])
        self.assertEqual(data["mode"], "pages")

    def test_page_has_no_login_or_secret_fields_and_can_be_framed_by_the_site(self):
        with Running(pages_guide()) as srv:
            status, headers, body = srv.call("/")
        html = body.decode("utf-8").lower()
        self.assertEqual(status, 200)
        for word in ("password", "bearer", "arn_bearer", "sign in", "log in", "login", "api_key", "api-key", "x-rider"):
            self.assertNotIn(word, html)
        self.assertIn("frame-ancestors https://www.slidphilabs.com", headers["Content-Security-Policy"])
        self.assertNotIn("X-Frame-Options", headers)
        self.assertEqual(headers["X-Content-Type-Options"], "nosniff")

    def test_old_gated_routes_are_gone(self):
        with Running(pages_guide()) as srv:
            for path in ("/api/turn", "/api/admit", "/api/release", "/explainer"):
                self.assertEqual(srv.call(path, {"prompt": "x"})[0], 404, path)

    def test_message_length_cap_and_bad_input(self):
        with Running(pages_guide()) as srv:
            self.assertEqual(srv.call("/api/chat", {"message": "x" * 501})[0], 400)
            self.assertEqual(srv.call("/api/chat", {"message": ""})[0], 400)
            self.assertEqual(srv.call("/api/chat", raw=b"not json")[0], 400)
            self.assertEqual(srv.call("/api/chat", raw=b"[1,2]")[0], 400)
            self.assertEqual(srv.call("/api/chat", raw=b"x" * 9000)[0], 413)

    def test_per_ip_rate_limit_returns_a_friendly_429(self):
        with Running(pages_guide(per_ip_minute=2)) as srv:
            for _ in range(2):
                self.assertEqual(srv.call("/api/chat", {"message": "hello"})[0], 200)
            status, headers, body = srv.call("/api/chat", {"message": "hello"})
        self.assertEqual(status, 429)
        self.assertIn("Retry-After", headers)
        self.assertIn("try again", json.loads(body)["message"])

    def test_different_visitors_have_separate_allowances(self):
        with Running(pages_guide(per_ip_minute=1)) as srv:
            hdr = lambda ip: {"Content-Type": "application/json", "X-Forwarded-For": ip}
            self.assertEqual(srv.call("/api/chat", {"message": "hello"}, hdr("1.1.1.1"))[0], 200)
            self.assertEqual(srv.call("/api/chat", {"message": "hello"}, hdr("2.2.2.2"))[0], 200)
            self.assertEqual(srv.call("/api/chat", {"message": "hello"}, hdr("1.1.1.1"))[0], 429)

    def test_a_visitor_cannot_dodge_the_limit_by_faking_forwarded_for(self):
        # Our proxy appends the real address last; anything a visitor put first is ignored.
        with Running(pages_guide(per_ip_minute=1)) as srv:
            first = {"Content-Type": "application/json", "X-Forwarded-For": "9.9.9.1, 7.7.7.7"}
            second = {"Content-Type": "application/json", "X-Forwarded-For": "9.9.9.2, 7.7.7.7"}
            self.assertEqual(srv.call("/api/chat", {"message": "hello"}, first)[0], 200)
            self.assertEqual(srv.call("/api/chat", {"message": "hello"}, second)[0], 429)

    def test_client_ip_rules(self):
        headers = {"Fly-Client-IP": "3.3.3.3", "X-Forwarded-For": "8.8.8.8, 4.4.4.4"}
        self.assertEqual(client_ip(headers, "10.0.0.1", {"FLY_APP_NAME": "x"}), "3.3.3.3")
        self.assertEqual(client_ip(headers, "10.0.0.1", {}), "4.4.4.4")  # not on Fly: Fly-Client-IP is not believed
        self.assertEqual(client_ip(headers, "10.0.0.1", {"SLID_LLM_TRUST_PROXY": "0"}), "10.0.0.1")
        self.assertEqual(client_ip({}, "10.0.0.1", {}), "10.0.0.1")

    def test_admin_usage_is_protected(self):
        with Running(pages_guide()) as srv:
            self.assertEqual(srv.call("/api/usage")[0], 404)  # no admin token configured: route does not exist
        with Running(pages_guide(), admin="s3cret") as srv:
            self.assertEqual(srv.call("/api/usage")[0], 401)
            self.assertEqual(srv.call("/api/usage", headers={"Authorization": "Bearer wrong"})[0], 401)
            status, _, body = srv.call("/api/usage", headers={"Authorization": "Bearer s3cret"})
            self.assertEqual(status, 200)
            self.assertIn("model_requests_cap", json.loads(body))

    def test_health_check_is_open_and_shows_no_secrets(self):
        with Running(pages_guide()) as srv:
            status, _, body = srv.call("/healthz")
        self.assertEqual((status, json.loads(body)), (200, {"ok": True, "mode": "pages"}))


if __name__ == "__main__":
    unittest.main()
