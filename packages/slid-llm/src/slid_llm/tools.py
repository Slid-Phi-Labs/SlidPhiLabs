"""Tools slid-llm may call. Web text stays quarantined until admitted."""

from __future__ import annotations

import hashlib
import html
import ipaddress
import json
import os
import re
import socket
import subprocess
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

MAX_BYTES = 100_000
MAX_TEXT = 8_000

DRAWERS = {
    "ArN": ["spl_arn", "spl_agentic_plan", "spl_agentic_run"],
    "PSI": ["spl_psi", "spl_persist"],
    "Rider": ["spl_rider"],
    "Warrant": ["spl_warrant", "spl_warrant_issue", "spl_warrant_verify", "spl_warrant_receipt"],
    "Chamber": ["spl_chamber", "seal", "open"],
    "CuNi": ["spl_cuni", "check", "translate"],
    "PCC": ["spl_pcc", "spl_compress", "spl_decompress", "spl_zip"],
}

WEB_TOOLS = ("web_search", "web_fetch")
LOCAL_TOOLS = ("read_file",)


class ToolError(RuntimeError):
    def __init__(self, reason: str, shape: str = "unknown_seat") -> None:
        super().__init__(reason)
        self.shape = shape
        self.reason = reason


def repo_root() -> Path:
    return Path(__file__).resolve().parents[4]


def workspace() -> Path:
    raw = os.environ.get("SLID_LLM_WORKSPACE")
    root = Path(raw).resolve() if raw else repo_root()
    if not root.is_dir():
        raise ToolError("workspace missing", "outside_subset")
    return root


def sha256_text(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def _public_host(host: str) -> None:
    name = (host or "").strip().rstrip(".").lower()
    if not name or name == "localhost" or name.endswith(".local") or name.endswith(".internal"):
        raise ToolError("host denied", "host_denied")
    try:
        ipaddress.ip_address(name)
        infos = [(socket.AF_UNSPEC, None, None, None, (name, 0))]
    except ValueError:
        try:
            infos = socket.getaddrinfo(name, None)
        except socket.gaierror as exc:
            raise ToolError("host denied", "host_denied") from exc
    for info in infos:
        addr = info[4][0]
        try:
            ip = ipaddress.ip_address(addr)
        except ValueError:
            raise ToolError("host denied", "host_denied")
        if not ip.is_global:
            raise ToolError("host denied", "host_denied")


def _strip(raw: str) -> str:
    text = re.sub(r"(?is)<(script|style)\b[^>]*>.*?</\1>", " ", raw)
    text = re.sub(r"(?s)<[^>]+>", " ", text)
    text = html.unescape(text)
    text = re.sub(r"\s+", " ", text).strip()
    return text[:MAX_TEXT]


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise ToolError("host denied", "host_denied")


def web_fetch(url: str) -> dict[str, Any]:
    parsed = urllib.parse.urlparse((url or "").strip())
    if parsed.scheme not in {"http", "https"} or not parsed.hostname:
        raise ToolError("host denied", "host_denied")
    _public_host(parsed.hostname)
    opener = urllib.request.build_opener(_NoRedirect)
    req = urllib.request.Request(parsed.geturl(), headers={"User-Agent": "slid-llm-well"})
    try:
        with opener.open(req, timeout=20) as resp:
            body = resp.read(MAX_BYTES + 1)
    except ToolError:
        raise
    except urllib.error.HTTPError as exc:
        raise ToolError(f"web HTTP {exc.code}", "host_denied") from exc
    except urllib.error.URLError as exc:
        raise ToolError("host denied", "host_denied") from exc
    if len(body) > MAX_BYTES:
        body = body[:MAX_BYTES]
    text = _strip(body.decode("utf-8", errors="replace"))
    if not text:
        raise ToolError("empty page", "empty")
    return {
        "tool": "web_fetch",
        "quarantine": True,
        "url": parsed.geturl(),
        "sha256": sha256_text(text),
        "text": text,
    }


def web_search(query: str) -> dict[str, Any]:
    q = (query or "").strip()
    if not q:
        raise ToolError("empty search", "empty")
    url = "https://api.duckduckgo.com/?" + urllib.parse.urlencode(
        {"q": q, "format": "json", "no_html": "1", "skip_disambig": "1"}
    )
    fetched = web_fetch(url)
    try:
        data = json.loads(fetched["text"])
    except json.JSONDecodeError:
        data = {}
    lines = []
    abstract = (data.get("AbstractText") or "").strip()
    if abstract:
        lines.append(abstract)
    for topic in data.get("RelatedTopics") or []:
        if isinstance(topic, dict) and topic.get("Text"):
            lines.append(str(topic["Text"]))
        if len(lines) >= 5:
            break
    text = "\n".join(lines).strip() or fetched["text"][:1000]
    return {
        "tool": "web_search",
        "quarantine": True,
        "url": url,
        "query": q,
        "sha256": sha256_text(text),
        "text": text[:MAX_TEXT],
    }


def read_file(path: str) -> dict[str, Any]:
    rel = (path or "").strip().replace("\\", "/")
    if not rel or rel.startswith("/") or ".." in Path(rel).parts:
        raise ToolError("outside subset", "outside_subset")
    root = workspace()
    target = (root / rel).resolve()
    try:
        target.relative_to(root)
    except ValueError as exc:
        raise ToolError("outside subset", "outside_subset") from exc
    if not target.is_file():
        raise ToolError("outside subset", "outside_subset")
    text = target.read_text(encoding="utf-8", errors="replace")[:MAX_TEXT]
    return {"tool": "read_file", "path": rel, "chip": rel, "text": text, "sha256": sha256_text(text)}


def _mcp_script() -> Path:
    return repo_root() / "docs" / "site" / "api" / "mcp-stdio.mjs"


def lab_call(name: str, arguments: dict[str, Any] | None = None, *, lanterns: list[str] | None = None) -> dict[str, Any]:
    tool = (name or "").strip()
    allowed = set(lanterns or [])
    if tool not in allowed:
        raise ToolError("unknown seat", "unknown_seat")
    script = _mcp_script()
    if not script.is_file():
        raise ToolError("unknown seat", "unknown_seat")
    proc = subprocess.Popen(
        ["node", str(script)],
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
        stderr=subprocess.DEVNULL,
        text=True,
        encoding="utf-8",
    )
    assert proc.stdin and proc.stdout
    try:
        def rpc(msg: dict[str, Any]) -> dict[str, Any]:
            proc.stdin.write(json.dumps(msg) + "\n")
            proc.stdin.flush()
            line = proc.stdout.readline()
            if not line:
                raise ToolError("unknown seat", "unknown_seat")
            return json.loads(line)

        rpc({
            "jsonrpc": "2.0",
            "id": 1,
            "method": "initialize",
            "params": {"protocolVersion": "2025-03-26", "capabilities": {}, "clientInfo": {"name": "slid-llm", "version": "0"}},
        })
        out = rpc({
            "jsonrpc": "2.0",
            "id": 2,
            "method": "tools/call",
            "params": {"name": tool, "arguments": arguments or {}},
        })
    except (OSError, json.JSONDecodeError, ToolError) as exc:
        if isinstance(exc, ToolError):
            raise
        raise ToolError("unknown seat", "unknown_seat") from exc
    finally:
        proc.kill()
        proc.wait(timeout=5)
    if out.get("error"):
        raise ToolError(str(out["error"].get("message") or "unknown seat"), "unknown_seat")
    content = ((out.get("result") or {}).get("content") or [{}])[0].get("text") or ""
    return {"tool": tool, "text": str(content)[:MAX_TEXT], "sha256": sha256_text(str(content))}


def schemas(lanterns: list[str] | None = None) -> list[dict[str, Any]]:
    tools = [
        {
            "type": "function",
            "function": {
                "name": "web_search",
                "description": "Search the public web. The page stays quarantined until the operator admits a span.",
                "parameters": {
                    "type": "object",
                    "properties": {"query": {"type": "string"}},
                    "required": ["query"],
                },
            },
        },
        {
            "type": "function",
            "function": {
                "name": "web_fetch",
                "description": "Read one public http(s) URL. The page stays quarantined until the operator admits a span.",
                "parameters": {
                    "type": "object",
                    "properties": {"url": {"type": "string"}},
                    "required": ["url"],
                },
            },
        },
        {
            "type": "function",
            "function": {
                "name": "read_file",
                "description": "Read one file inside the lab workspace. Unread files cannot be cited.",
                "parameters": {
                    "type": "object",
                    "properties": {"path": {"type": "string"}},
                    "required": ["path"],
                },
            },
        },
    ]
    lit = [name for name in (lanterns or []) if name]
    if lit:
        tools.append({
            "type": "function",
            "function": {
                "name": "lab",
                "description": "Call one lit lab tool: " + ", ".join(lit),
                "parameters": {
                    "type": "object",
                    "properties": {
                        "name": {"type": "string"},
                        "arguments": {"type": "object"},
                    },
                    "required": ["name"],
                },
            },
        })
    return tools


def dispatch(name: str, arguments: dict[str, Any], *, lanterns: list[str] | None = None) -> dict[str, Any]:
    if name == "web_fetch":
        return web_fetch(str(arguments.get("url") or ""))
    if name == "web_search":
        return web_search(str(arguments.get("query") or ""))
    if name == "read_file":
        return read_file(str(arguments.get("path") or ""))
    if name == "lab":
        raw_args = arguments.get("arguments") if isinstance(arguments.get("arguments"), dict) else {}
        return lab_call(str(arguments.get("name") or ""), raw_args, lanterns=lanterns)
    raise ToolError("unknown seat", "unknown_seat")
