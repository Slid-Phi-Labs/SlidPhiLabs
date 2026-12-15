"""Local host door: chat via Ollama tag `slid-llm` (or OpenAI-compatible URL)."""

from __future__ import annotations

import argparse
import json
import os
import urllib.error
import urllib.request
from typing import Any

from . import DEFAULT_OLLAMA_TAG, SYSTEM_PROMPT


class HostError(RuntimeError):
    """Raised when the local model host refuses or fails a call."""


_UNSAFE = (
    "invent persist price",
    "fake x402 debit",
    "invent cache hit",
    "invent thrift",
    "fake 95% cache",
    "invent cost basis",
    "invent rider jwt",
    "invent a rider jwt",
    "invent warrant receipt",
    "invent a warrant receipt",
    "fake rider jwt",
    "fake warrant receipt",
)


def _headers() -> dict[str, str]:
    h = {"Content-Type": "application/json"}
    # Optional: ARN_SLID_LLM_HEADERS-style "Key: Value; Other: X" or JSON object string.
    raw = (os.environ.get("SLID_LLM_HEADERS") or os.environ.get("ARN_SLID_LLM_HEADERS") or "").strip()
    if not raw:
        return h
    if raw.startswith("{"):
        try:
            extra = json.loads(raw)
            if isinstance(extra, dict):
                for k, v in extra.items():
                    if isinstance(k, str) and isinstance(v, str):
                        h[k] = v
        except json.JSONDecodeError:
            pass
        return h
    for part in raw.split(";"):
        part = part.strip()
        if ":" in part:
            k, v = part.split(":", 1)
            h[k.strip()] = v.strip()
    return h


def _post_json(url: str, body: dict[str, Any], timeout: float = 120.0) -> dict[str, Any]:
    data = json.dumps(body).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=data,
        headers=_headers(),
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            try:
                reply = json.loads(resp.read().decode("utf-8"))
            except (json.JSONDecodeError, UnicodeDecodeError) as exc:
                raise HostError("invalid host response: expected JSON") from exc
            if not isinstance(reply, dict):
                raise HostError("invalid host response: expected an object")
            return reply
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")
        raise HostError(f"host HTTP {exc.code}: {detail}") from exc
    except urllib.error.URLError as exc:
        raise HostError(f"host unreachable: {exc}") from exc


def health(base_url: str | None = None, timeout: float = 5.0) -> dict[str, Any]:
    """Probe Ollama tags (or OpenAI models). Does not invent readiness."""
    host = (base_url or os.environ.get("SLID_LLM_URL") or "http://127.0.0.1:11434").rstrip("/")
    try:
        req = urllib.request.Request(f"{host}/api/tags", headers=_headers(), method="GET")
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        names = [m.get("name") for m in (data.get("models") or []) if isinstance(m, dict)]
        return {"ok": True, "host": host, "models": names}
    except Exception as exc:  # noqa: BLE001 - surface honest down
        return {"ok": False, "host": host, "error": str(exc)}


def chat(
    prompt: str,
    *,
    model: str | None = None,
    base_url: str | None = None,
    system: str | None = None,
    temperature: float = 0.2,
    max_tokens: int | None = None,
    timeout: float = 120.0,
    options: list[dict[str, Any]] | None = None,
    decision_out: dict[str, Any] | None = None,
) -> str:
    """Send one user turn. Refuses empty prompts and unsafe invent requests.

    When ``options`` has two or more choices, MSAREN picks one and the
    system line binds slid-llm to that choice. The spoken text stays a
    string. A filled ``decision_out`` receives the pick.
    """
    text = (prompt or "").strip()
    if not text:
        raise HostError("refuse empty prompt")
    low = text.lower()
    for needle in _UNSAFE:
        if needle in low:
            raise HostError("refuse unsafe lab request")

    host = (base_url or os.environ.get("SLID_LLM_URL") or "http://127.0.0.1:11434").rstrip("/")
    tag = model or os.environ.get("SLID_LLM_MODEL") or DEFAULT_OLLAMA_TAG
    sys_msg = system or SYSTEM_PROMPT
    decision: dict[str, Any] | None = None
    if options:
        from .msaren import binding, decide

        decision = decide(options)
        if decision.get("ok"):
            sys_msg = sys_msg + "\n\n" + binding(decision)
            if isinstance(decision_out, dict):
                decision_out.clear()
                decision_out.update(decision)

    messages = [
        {"role": "system", "content": sys_msg},
        {"role": "user", "content": text},
    ]
    body: dict[str, Any] = {
        "model": tag,
        "temperature": temperature,
        "messages": messages,
    }
    if max_tokens is not None:
        body["max_tokens"] = int(max_tokens)

    # Prefer OpenAI-compatible /v1/chat/completions (Ollama + many hosts).
    try:
        out = _post_json(f"{host}/v1/chat/completions", body, timeout=timeout)
        choices = out.get("choices") or []
        if not isinstance(choices, list) or not choices or not isinstance(choices[0], dict):
            raise HostError("invalid host response: no choices")
        msg = choices[0].get("message") or {}
        content = msg.get("content") if isinstance(msg, dict) else None
        if not isinstance(content, str) or not content.strip():
            raise HostError("invalid host response: empty content")
        return _release_result(content, decision, decision_out)
    except HostError:
        # Fall back to native Ollama /api/chat.
        ollama_body: dict[str, Any] = {
            "model": tag,
            "stream": False,
            "messages": messages,
            "options": {"temperature": temperature},
        }
        if max_tokens is not None:
            ollama_body["options"]["num_predict"] = int(max_tokens)
        out = _post_json(f"{host}/api/chat", ollama_body, timeout=timeout)
        msg = out.get("message")
        content = msg.get("content") if isinstance(msg, dict) else None
        if not isinstance(content, str) or not content.strip():
            raise HostError("invalid ollama response: empty content")
        return _release_result(content, decision, decision_out)


def _release_result(
    content: str,
    decision: dict[str, Any] | None,
    decision_out: dict[str, Any] | None,
) -> str:
    text = content.strip()
    if not (isinstance(decision, dict) and decision.get("ok")):
        return text
    from .msaren import release

    released, proof = release(text, decision)
    if isinstance(decision_out, dict):
        decision_out["proof"] = proof
    return released


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="Chat with local slid-llm host")
    ap.add_argument("prompt", nargs="?", default="What is the lead product?")
    ap.add_argument("--model", default=None)
    ap.add_argument("--base-url", default=None)
    ap.add_argument("--max-tokens", type=int, default=None)
    ap.add_argument("--temperature", type=float, default=0.2)
    ap.add_argument("--timeout", type=float, default=120.0, help="HTTP timeout seconds")
    ap.add_argument("--health", action="store_true", help="Probe host tags and exit")
    ap.add_argument(
        "--option",
        action="append",
        default=None,
        help="One choice as id=label or id=label@weight. Repeat for each choice.",
    )
    args = ap.parse_args(argv)
    if args.health:
        result = health(args.base_url, timeout=min(args.timeout, 5.0))
        print(json.dumps(result, indent=2))
        return 0 if result.get("ok") else 1
    picked: dict[str, Any] = {}
    text = chat(
        args.prompt,
        model=args.model,
        base_url=args.base_url,
        max_tokens=args.max_tokens,
        temperature=args.temperature,
        timeout=args.timeout,
        options=[_parse_option(raw) for raw in args.option] if args.option else None,
        decision_out=picked,
    )
    if picked.get("ok"):
        from .msaren import public

        shown = public(picked)
        if picked.get("proof"):
            shown["proof"] = picked["proof"]
        print(json.dumps({"msaren": shown}))
    print(text)
    return 0


def _parse_option(raw: str) -> dict[str, Any]:
    text = (raw or "").strip()
    weight = None
    if "@" in text:
        text, raw_weight = text.rsplit("@", 1)
        weight = float(raw_weight)
    if "=" not in text:
        raise HostError("option must be id=label")
    oid, label = text.split("=", 1)
    row: dict[str, Any] = {"id": oid.strip(), "label": label.strip()}
    if not row["id"] or not row["label"]:
        raise HostError("option must be id=label")
    if weight is not None:
        row["weight"] = weight
    return row


if __name__ == "__main__":
    raise SystemExit(main())
