"""Web server for the open Slid Phi Labs product guide.

    GET  /            the chat page (no sign-in)
    GET  /healthz     {"ok": true, "mode": "model" | "pages"}
    POST /api/chat    {"message": "...", "history": [{"role": "user", "content": "..."}]}
    GET  /api/usage   today's counters; needs SLID_LLM_ADMIN_TOKEN (404 when unset)

Settings come from the environment and never reach the browser:
SLID_LLM_URL / SLID_LLM_MODEL / SLID_LLM_API_KEY (the model, optional),
SLID_LLM_ADMIN_TOKEN (optional), SLID_LLM_PER_IP_MINUTE, SLID_LLM_PER_IP_DAY,
SLID_LLM_DAILY_REQUESTS, SLID_LLM_DAILY_TOKENS, SLID_LLM_TRUST_PROXY.
"""

from __future__ import annotations

import hmac
import json
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any

from .guide import MAX_MESSAGE_CHARS, Guide, GuideError
from .limits import (
    DEFAULT_MODEL_REQUESTS_PER_DAY,
    DEFAULT_MODEL_TOKENS_PER_DAY,
    DEFAULT_PER_IP_DAY,
    DEFAULT_PER_IP_MINUTE,
    Limits,
)

PAGE = Path(__file__).with_name("chat.html")
STATIC = Path(__file__).resolve().parents[2] / "static"
MAX_BODY = 8_192
SITE_ORIGINS = "https://www.slidphilabs.com https://slidphilabs.com"
SECURITY_HEADERS = {
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Content-Security-Policy": (
        "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'self'; "
        f"connect-src 'self'; frame-ancestors {SITE_ORIGINS}; base-uri 'none'; form-action 'none'"
    ),
}


def _int_env(name: str, default: int) -> int:
    try:
        value = int(os.environ.get(name) or default)
    except ValueError:
        return default
    return value if value > 0 else default


def limits_from_env() -> Limits:
    return Limits(
        per_ip_minute=_int_env("SLID_LLM_PER_IP_MINUTE", DEFAULT_PER_IP_MINUTE),
        per_ip_day=_int_env("SLID_LLM_PER_IP_DAY", DEFAULT_PER_IP_DAY),
        model_requests_per_day=_int_env("SLID_LLM_DAILY_REQUESTS", DEFAULT_MODEL_REQUESTS_PER_DAY),
        model_tokens_per_day=_int_env("SLID_LLM_DAILY_TOKENS", DEFAULT_MODEL_TOKENS_PER_DAY),
    )


def client_ip(headers: Any, peer: str, env: dict[str, str] | None = None) -> str:
    """Best guess at the visitor's address.

    Fly adds Fly-Client-IP itself, so it is only believed when running on Fly.
    Anywhere else a visitor could send that header, so we use the last address
    in X-Forwarded-For (the one our own proxy wrote) when a proxy is trusted.
    """
    env = os.environ if env is None else env
    if env.get("FLY_APP_NAME"):
        fly = (headers.get("Fly-Client-IP") or "").strip()
        if fly:
            return fly[:64]
    if (env.get("SLID_LLM_TRUST_PROXY", "1") or "1") != "0":
        forwarded = (headers.get("X-Forwarded-For") or "").split(",")[-1].strip()
        if forwarded:
            return forwarded[:64]
    return peer


def make_handler(guide: Guide, admin_token: str = "") -> type[BaseHTTPRequestHandler]:
    class Handler(BaseHTTPRequestHandler):
        timeout = 15
        server_version = "slid-llm-guide"
        sys_version = ""

        def log_message(self, fmt: str, *args: Any) -> None:  # keep message text and IPs out of the logs
            return

        def _send(self, status: int, body: bytes, kind: str, extra: dict[str, str] | None = None) -> None:
            self.send_response(status)
            self.send_header("Content-Type", kind)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            for key, value in {**SECURITY_HEADERS, **(extra or {})}.items():
                self.send_header(key, value)
            self.end_headers()
            self.wfile.write(body)

        def _json(self, status: int, payload: dict[str, Any], extra: dict[str, str] | None = None) -> None:
            self._send(status, json.dumps(payload).encode("utf-8"), "application/json; charset=utf-8", extra)

        def do_GET(self) -> None:
            path = self.path.split("?", 1)[0]
            if path == "/":
                html = PAGE.read_text(encoding="utf-8").replace("__MAX_CHARS__", str(MAX_MESSAGE_CHARS))
                self._send(200, html.encode("utf-8"), "text/html; charset=utf-8")
            elif path == "/healthz":
                self._json(200, {"ok": True, "mode": guide.mode})
            elif path == "/static/sp-logo.png":
                self._send(200, (STATIC / "sp-logo.png").read_bytes(), "image/png")
            elif path == "/api/usage" and admin_token:
                given = (self.headers.get("Authorization") or "").removeprefix("Bearer ").strip()
                if hmac.compare_digest(given.encode(), admin_token.encode()):
                    self._json(200, {"mode": guide.mode, **guide.limits.usage()})
                else:
                    self._json(401, {"error": "unauthorized"})
            else:
                self._json(404, {"error": "not_found"})

        def do_POST(self) -> None:
            if self.path.split("?", 1)[0] != "/api/chat":
                self._json(404, {"error": "not_found"})
                return
            try:
                length = int(self.headers.get("Content-Length") or "0")
            except ValueError:
                length = -1
            if length <= 0 or length > MAX_BODY:
                self._json(413, {"error": "too_big", "message": "That message is too big to send."})
                return
            try:
                data = json.loads(self.rfile.read(length).decode("utf-8"))
                if not isinstance(data, dict):
                    raise ValueError
            except (ValueError, UnicodeDecodeError):
                self._json(400, {"error": "bad_request", "message": "I couldn't read that. Please try again."})
                return
            ip = client_ip(self.headers, self.client_address[0])
            verdict = guide.limits.check_visitor(ip)
            if not verdict.ok:
                when = "a minute" if verdict.reason == "minute" else "tomorrow"
                self._json(
                    429,
                    {
                        "error": "slow_down",
                        "message": f"You're asking quickly, and I want to keep this free for everyone. Please try again in {when}.",
                        "retry_after": verdict.retry_after,
                    },
                    {"Retry-After": str(verdict.retry_after)},
                )
                return
            try:
                self._json(200, guide.reply(data.get("message"), data.get("history")))
            except GuideError as exc:
                self._json(400, {"error": exc.code, "message": exc.message})

    return Handler


def main() -> int:
    guide = Guide(limits=limits_from_env())
    handler = make_handler(guide, os.environ.get("SLID_LLM_ADMIN_TOKEN", ""))
    port = int(os.environ.get("PORT") or "8080")
    host = "0.0.0.0" if os.environ.get("PORT") or os.environ.get("FLY_APP_NAME") else "127.0.0.1"
    server = ThreadingHTTPServer((host, port), handler)
    server.daemon_threads = True
    print(f"slid-llm guide on {host}:{port} (answers from {guide.mode})", flush=True)
    server.serve_forever()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
