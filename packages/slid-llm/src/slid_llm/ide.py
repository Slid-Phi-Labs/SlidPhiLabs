"""The well. slid-llm sits in the middle of a night lab bench."""

from __future__ import annotations

import html
import json
import os
import secrets
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from string import Template
from typing import Any
from urllib.parse import parse_qs

from .host import HostError, turn
from .meter import live_balance, quote_chat
from .tools import DRAWERS, sha256_text

CAP = 8_000
PAGE = Template(Path(__file__).with_name("ide.html").read_text(encoding="utf-8"))
SESSIONS: dict[str, dict[str, Any]] = {}


def _blank() -> dict[str, Any]:
    return {
        "spent": 0,
        "page": None,
        "volume": [],
        "quarantine": [],
        "witness": [],
        "chips": [],
        "lanterns": [],
        "admitted": [],
        "iris": "",
        "bearer": "",
        "quote": None,
        "balance": None,
    }


def _session(sid: str | None) -> tuple[str, dict[str, Any]]:
    if not sid or sid not in SESSIONS:
        sid = secrets.token_hex(8)
        SESSIONS[sid] = _blank()
    return sid, SESSIONS[sid]


def _witness(state: dict[str, Any], kind: str, payload: Any) -> str:
    digest = sha256_text(kind + "\n" + json.dumps(payload, sort_keys=True, ensure_ascii=False, default=str))
    state["witness"].append({"kind": kind, "sha256": digest})
    return digest


def _estimate(text: str) -> int:
    return max(1, len(text) // 4)


def _frost_step(spent: int) -> int:
    if spent <= 0:
        return 0
    fraction = spent / CAP
    if fraction < 0.8:
        return 0
    if fraction >= 1:
        return 5
    return 1 + int((fraction - 0.8) / 0.05)


def _canonical(page: dict[str, Any]) -> str:
    body = {
        "prompt": page.get("prompt"),
        "answer": page.get("answer"),
        "mission": (page.get("echo") or {}).get("mission"),
        "tools": page.get("tools") or [],
        "chips": page.get("chips") or [],
        "admitted": page.get("admitted") or [],
    }
    return json.dumps(body, sort_keys=True, ensure_ascii=False)


def apply_turn(state: dict[str, Any], form: dict[str, Any]) -> None:
    prompt = str(form.get("prompt") or "").strip()
    keys = str(form.get("keys_met") or "") in {"1", "on", "true"}
    lanterns = form.get("lantern") or []
    if isinstance(lanterns, str):
        lanterns = [lanterns]
    state["lanterns"] = [name for name in lanterns if name]
    pasted = str(form.get("arn_bearer") or "").strip()
    if pasted:
        state["bearer"] = pasted
    quote = quote_chat(prompt or " ")
    state["quote"] = quote
    if not keys:
        state["page"] = {
            "prompt": prompt or "Sealed",
            "answer": "The halves are apart. The desk stays sealed.",
            "echo": {"mission": prompt, "holds": False, "reason": "sealed"},
            "tools": [],
            "chips": list(state["chips"]),
            "chain": [{"name": "you", "sig": "sealed"}],
            "shape": "",
            "strike": False,
            "chain_break": False,
            "admitted": [item["sha256"] for item in state["admitted"]],
        }
        state["iris"] = ""
        _witness(state, "sealed", {"prompt": prompt})
        return
    if not state.get("bearer"):
        _refuse_meter(state, prompt, quote, "account_required", "An ArN bearer is required. Claim at https://www.slidphilabs.com/claim")
        return
    try:
        balance = live_balance(state["bearer"])
    except PermissionError as exc:
        _refuse_meter(state, prompt, quote, str(exc), str(exc).replace("_", " "))
        return
    state["balance"] = balance
    if balance < int(quote["arn_tokens"]):
        _refuse_meter(
            state,
            prompt,
            quote,
            "insufficient_tokens",
            f"Balance {balance} is under the quote {quote['label']}.",
        )
        return
    if state["spent"] >= CAP:
        state["page"] = {
            "prompt": prompt or "Frozen",
            "answer": "Frozen. Release thaws the well.",
            "echo": {"mission": prompt, "holds": False, "reason": "frozen"},
            "tools": [],
            "chips": list(state["chips"]),
            "chain": [{"name": "you", "sig": "frozen"}],
            "shape": "host_denied",
            "strike": True,
            "chain_break": False,
            "admitted": [],
        }
        state["iris"] = "close"
        _witness(state, "frozen", {"spent": state["spent"]})
        return
    try:
        result = turn(prompt, lanterns=state["lanterns"], admitted=list(state["admitted"]))
    except HostError as exc:
        if state.get("page"):
            state["volume"].append(state["page"])
        state["page"] = {
            "prompt": prompt,
            "answer": exc.reason,
            "echo": {"mission": prompt[:160], "holds": False, "reason": exc.reason},
            "tools": [],
            "chips": list(state["chips"]),
            "chain": [{"name": "you", "sig": sha256_text(prompt)[:8]}, {"name": "slid-llm", "sig": "break"}],
            "shape": exc.shape,
            "strike": True,
            "chain_break": exc.shape == "unknown_seat",
            "admitted": [item["sha256"] for item in state["admitted"]],
        }
        state["iris"] = "close"
        _witness(state, "refuse", {"shape": exc.shape, "reason": exc.reason})
        return
    if state.get("page"):
        state["volume"].append(state["page"])
    for spec in result["quarantine"]:
        state["quarantine"].append({
            "sha256": spec["sha256"],
            "url": spec.get("url") or spec.get("query") or "",
            "text": spec["text"],
            "tool": spec["tool"],
        })
    for chip in result["chips"]:
        if chip not in state["chips"]:
            state["chips"].append(chip)
    state["spent"] += _estimate(prompt) + _estimate(result["answer"])
    state["page"] = {
        "prompt": prompt,
        "answer": result["answer"],
        "echo": result["echo"],
        "tools": result["tools"],
        "chips": list(state["chips"]),
        "chain": result["chain"],
        "shape": "",
        "strike": result["strike"],
        "chain_break": False,
        "admitted": [item["sha256"] for item in state["admitted"]],
    }
    state["iris"] = "close"
    _witness(state, "page", json.loads(_canonical(state["page"])))


def _refuse_meter(state: dict[str, Any], prompt: str, quote: dict[str, Any], code: str, answer: str) -> None:
    if state.get("page"):
        state["volume"].append(state["page"])
    state["page"] = {
        "prompt": prompt or code,
        "answer": answer,
        "echo": {"mission": prompt, "holds": False, "reason": code},
        "tools": [],
        "chips": list(state["chips"]),
        "chain": [{"name": "you", "sig": "meter"}],
        "shape": "host_denied" if code == "insufficient_tokens" else "empty",
        "strike": True,
        "chain_break": False,
        "admitted": [],
        "quote": quote,
    }
    state["iris"] = "close"
    _witness(state, "refuse", {"code": code, "schema": quote["schema"], "arn_tokens": quote["arn_tokens"]})


def apply_admit(state: dict[str, Any], form: dict[str, Any]) -> None:
    digest = str(form.get("sha") or "")
    span = str(form.get("span") or "").strip()
    spec = next((item for item in state["quarantine"] if item["sha256"] == digest), None)
    if not spec or not span or span not in spec["text"]:
        state["page"] = {
            "prompt": "Admit",
            "answer": "That span is outside the specimen.",
            "echo": {"mission": "admit", "holds": False, "reason": "outside subset"},
            "tools": [],
            "chips": list(state["chips"]),
            "chain": [],
            "shape": "outside_subset",
            "strike": True,
            "chain_break": False,
            "admitted": [],
        }
        _witness(state, "refuse", {"shape": "outside_subset"})
        return
    state["admitted"].append({"sha256": digest, "text": span})
    state["iris"] = "open"
    _witness(state, "admit", {"sha256": digest})


def apply_release(state: dict[str, Any]) -> None:
    state["spent"] = 0
    state["iris"] = "open"
    _witness(state, "release", {"cap": CAP})


def apply_open(state: dict[str, Any], form: dict[str, Any]) -> None:
    wanted = str(form.get("id") or "")
    for index, page in enumerate(state["volume"]):
        if page.get("id") == wanted or sha256_text(_canonical(page))[:8] == wanted:
            current = state.get("page")
            state["page"] = state["volume"].pop(index)
            if current:
                state["volume"].append(current)
            state["iris"] = "open"
            _witness(state, "open", {"id": wanted})
            return


def _esc(text: Any) -> str:
    return html.escape(str(text if text is not None else ""), quote=True)


def render(state: dict[str, Any]) -> str:
    page = state.get("page")
    digest = sha256_text(_canonical(page)) if page else ""
    gutter = digest[:8]
    frost = _frost_step(state["spent"])
    frozen = "1" if state["spent"] >= CAP else ""
    drawers = []
    lit = set(state.get("lanterns") or [])
    for name, calls in DRAWERS.items():
        items = []
        for call in calls:
            checked = " checked" if call in lit else ""
            items.append(
                f'<li><label><input type="checkbox" name="lantern" value="{_esc(call)}" form="desk"{checked}> {_esc(call)}</label></li>'
            )
        drawers.append(f"<details><summary>{_esc(name)}</summary><ul class=\"lanterns\">{''.join(items)}</ul></details>")
    if not page:
        page_html = "<p>The well is dark. Meet the halves, then write one page.</p>"
        page_class = ""
        seal = ""
    else:
        echo = page.get("echo") or {}
        strike = " strike" if page.get("strike") else ""
        hold = "Holds" if echo.get("holds") else "Mismatch: " + str(echo.get("reason") or "")
        chain = "".join(
            f"<li>{_esc(link.get('name'))} <code>{_esc(link.get('sig'))}</code></li>"
            for link in page.get("chain") or []
        )
        shape = str(page.get("shape") or "")
        page_class = "page-broken" if page.get("chain_break") else ""
        if shape:
            page_class = (page_class + f" shape-{shape}").strip()
        reason = f'<p class="reason">{_esc(shape.replace("_", " "))}</p>' if shape else ""
        crack = "<p class=\"reason\">Chain break</p>" if page.get("chain_break") else ""
        seal = (
            f'<button type="button" class="digest gutter" popovertarget="seal-json">{_esc(gutter)}</button>'
            f'<div id="seal-json" popover><pre>{_esc(_canonical(page))}</pre></div>'
        )
        page_html = (
            f"{reason}{crack}<h2>{_esc(page.get('prompt'))}</h2>"
            f'<p class="echo{strike}">Mission: {_esc(echo.get("mission"))}</p>'
            f'<p class="answer{strike}">{_esc(page.get("answer"))}</p>'
            f"<p>{_esc(hold)}</p><ol class=\"chain\">{chain}</ol>{seal}"
        )
    chips = "".join(f"<li>{_esc(chip)}</li>" for chip in state.get("chips") or [])
    volume = []
    for old in state.get("volume") or []:
        old_id = sha256_text(_canonical(old))[:8]
        old["id"] = old_id
        volume.append(
            "<li><form method=\"post\" action=\"/api/open\">"
            f'<input type="hidden" name="id" value="{_esc(old_id)}">'
            f"<button type=\"submit\">{_esc(old_id)} {_esc(str(old.get('prompt') or '')[:32])}</button></form></li>"
        )
    quarantine = []
    for spec in state.get("quarantine") or []:
        quarantine.append(
            f'<article class="specimen" data-sha="{_esc(spec["sha256"])}">'
            f"<p><code>{_esc(spec['sha256'][:8])}</code> {_esc(spec.get('url'))}</p>"
            f'<p draggable="true">{_esc(spec["text"][:240])}</p>'
            '<form method="post" action="/api/admit">'
            f'<input type="hidden" name="sha" value="{_esc(spec["sha256"])}">'
            f'<input type="hidden" name="span" value="{_esc(spec["text"][:240])}">'
            '<button type="submit">Admit</button></form></article>'
        )
    witness = "".join(
        f"<li>{_esc(item['kind'])} {_esc(item['sha256'])}</li>" for item in state.get("witness") or []
    )
    notches = []
    count = len((page or {}).get("tools") or [])
    for index in range(8):
        angle = index * 45
        on = "1" if index < count else "0"
        notches.append(
            f'<span class="notch" data-on="{on}" style="transform: rotate({angle}deg)"></span>'
        )
    fraction = min(1, state["spent"] / CAP)
    quote = state.get("quote") or {}
    balance = state.get("balance")
    status = f"session cap {state['spent']}/{CAP}"
    if quote:
        status += f" · quote {quote.get('label')}"
    if balance is not None:
        status += f" · balance {balance} tokens (${balance / 100:.2f})"
    if frozen:
        status += " Frozen"
    elif fraction >= 0.8:
        status += " Frost"
    return PAGE.substitute(
        status=_esc(status),
        drawers="".join(drawers),
        page=page_html,
        page_class=page_class,
        volume="".join(volume) or "<li>The volume is empty.</li>",
        quarantine="".join(quarantine) or "<p>No specimens.</p>",
        witness=witness or "<li>The witness is silent.</li>",
        chips=chips or "<li>No file has been read.</li>",
        frost=str(frost),
        frozen=frozen,
        iris=state.get("iris") or "",
        notches="".join(notches),
    )


def _cookie(header: str | None) -> str | None:
    if not header:
        return None
    for part in header.split(";"):
        name, _, value = part.strip().partition("=")
        if name == "well":
            return value
    return None


def _form(body: bytes) -> dict[str, Any]:
    parsed = parse_qs(body.decode("utf-8", errors="replace"), keep_blank_values=True)
    out: dict[str, Any] = {}
    for key, values in parsed.items():
        out[key] = values if len(values) > 1 else values[0]
    return out


class WellHandler(BaseHTTPRequestHandler):
    def log_message(self, fmt: str, *args: Any) -> None:
        return

    def _send(self, status: int, body: bytes, sid: str, content_type: str = "text/html; charset=utf-8") -> None:
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Set-Cookie", f"well={sid}; HttpOnly; SameSite=Lax; Path=/")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self) -> None:
        path = self.path.split("?", 1)[0]
        if path == "/explainer":
            return self._file(Path(__file__).resolve().parents[2] / "brand" / "explainer.html")
        if path.startswith("/brand/"):
            root = (Path(__file__).resolve().parents[2] / "brand").resolve()
            target = (root / path[len("/brand/"):]).resolve()
            try:
                target.relative_to(root)
            except ValueError:
                target = None
            if target is None or not target.is_file():
                self.send_error(404)
                return
            return self._file(target)
        sid, state = _session(_cookie(self.headers.get("Cookie")))
        state["iris"] = state.get("iris") or ""
        page = render(state).encode("utf-8")
        state["iris"] = ""
        self._send(200, page, sid)

    def _file(self, path: Path) -> None:
        kind = {
            ".html": "text/html; charset=utf-8",
            ".css": "text/css; charset=utf-8",
            ".svg": "image/svg+xml",
            ".png": "image/png",
        }.get(path.suffix.lower(), "application/octet-stream")
        body = path.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self) -> None:
        sid, state = _session(_cookie(self.headers.get("Cookie")))
        length = int(self.headers.get("Content-Length") or "0")
        form = _form(self.rfile.read(min(length, 200_000)))
        path = self.path.split("?", 1)[0]
        if path == "/api/turn":
            apply_turn(state, form)
        elif path == "/api/admit":
            apply_admit(state, form)
        elif path == "/api/release":
            apply_release(state)
        elif path == "/api/open":
            apply_open(state, form)
        self.send_response(303)
        self.send_header("Location", "/")
        self.send_header("Set-Cookie", f"well={sid}; HttpOnly; SameSite=Lax; Path=/")
        self.end_headers()


def main(argv: list[str] | None = None) -> int:
    host = "0.0.0.0" if os.environ.get("FLY_APP_NAME") or os.environ.get("PORT") else "127.0.0.1"
    preferred = int(os.environ.get("PORT") or os.environ.get("SLID_LLM_IDE_PORT") or "9876")
    ports = [preferred] + [port for port in (9876, 9890, 8080, 4173) if port != preferred]
    server = None
    bound = preferred
    for port in ports:
        try:
            server = ThreadingHTTPServer((host, port), WellHandler)
            bound = port
            break
        except OSError:
            continue
    if server is None:
        raise SystemExit("no open port for the well")
    print(f"slid-llm well  http://127.0.0.1:{bound}", flush=True)
    server.serve_forever()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
