"""One NVIDIA NIM chat that can call the lab tools, the web, and a file read.

NIM does not dial MCP itself. This client sends the tool list, runs whatever
the model asks for, and returns the tool result on the next turn.
"""

from __future__ import annotations

import argparse
import json
import os
import urllib.error
import urllib.request
from typing import Any

from .host import HostError
from .tools import DRAWERS, ToolError, dispatch, schemas

NVIDIA_URL = "https://integrate.api.nvidia.com/v1/chat/completions"
DEFAULT_MODEL = "meta/llama-3.3-70b-instruct"


def lab_names() -> list[str]:
    names: list[str] = []
    for calls in DRAWERS.values():
        names.extend(calls)
    return names


def meld_tools() -> list[dict[str, Any]]:
    """Local web and file tools, plus one function per lit lab call."""
    tools = [item for item in schemas(None) if item["function"]["name"] != "lab"]
    for name in lab_names():
        tools.append({
            "type": "function",
            "function": {
                "name": name,
                "description": f"Slid Phi Labs tool {name}.",
                "parameters": {"type": "object", "properties": {}, "additionalProperties": True},
            },
        })
    return tools


def _post(body: dict[str, Any], key: str) -> dict[str, Any]:
    req = urllib.request.Request(
        NVIDIA_URL,
        data=json.dumps(body).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {key}",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")[:300]
        raise HostError(f"nvidia HTTP {exc.code}: {detail}") from exc
    except urllib.error.URLError as exc:
        raise HostError(f"nvidia unreachable: {exc}") from exc


def _args(raw: Any) -> dict[str, Any]:
    if isinstance(raw, dict):
        return raw
    if isinstance(raw, str) and raw.strip():
        try:
            parsed = json.loads(raw)
        except json.JSONDecodeError:
            return {}
        return parsed if isinstance(parsed, dict) else {}
    return {}


def _calls_from(msg: dict[str, Any]) -> list[dict[str, Any]]:
    calls: list[dict[str, Any]] = []
    for call in msg.get("tool_calls") or []:
        if not isinstance(call, dict):
            continue
        fn = call.get("function") if isinstance(call.get("function"), dict) else {}
        name = str(fn.get("name") or "").strip()
        if not name:
            continue
        calls.append({"name": name, "arguments": _args(fn.get("arguments"))})
    return calls


def _run_call(name: str, arguments: dict[str, Any], lanterns: list[str]) -> str:
    if name in {"web_fetch", "web_search", "read_file"}:
        result = dispatch(name, arguments, lanterns=lanterns)
    else:
        result = dispatch("lab", {"name": name, "arguments": arguments}, lanterns=lanterns)
    if result.get("quarantine"):
        return f"quarantine {result['sha256']} {result.get('url') or ''} not admitted"
    return str(result.get("text") or "")[:8000]


def meld(
    prompt: str,
    *,
    model: str | None = None,
    max_rounds: int = 4,
    options: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    text = (prompt or "").strip()
    if not text:
        raise HostError("refuse empty prompt", "empty")
    key = (os.environ.get("NVIDIA_API_KEY") or "").strip()
    if not key:
        raise HostError("NVIDIA_API_KEY missing", "empty")
    tag = model or os.environ.get("NVIDIA_MODEL") or DEFAULT_MODEL
    lanterns = lab_names()
    tools = meld_tools()
    system = (
        "You are Hasp on NVIDIA NIM. Call a tool when the answer depends on the lab, "
        "the web, or a file. Do not invent tool results. Web pages stay quarantined."
    )
    decision: dict[str, Any] | None = None
    if options:
        from .msaren import binding, decide

        decision = decide(options)
        if decision.get("ok"):
            system = system + "\n\n" + binding(decision)
    messages: list[dict[str, Any]] = [
        {"role": "system", "content": system},
        {"role": "user", "content": text},
    ]
    used: list[str] = []
    for _ in range(max_rounds):
        payload = _post(
            {"model": tag, "temperature": 0.2, "messages": messages, "tools": tools, "tool_choice": "auto"},
            key,
        )
        choices = payload.get("choices") or []
        if not choices:
            raise HostError("nvidia empty choices", "empty")
        msg = choices[0].get("message") or {}
        calls = _calls_from(msg)
        content = msg.get("content") if isinstance(msg.get("content"), str) else ""
        if not calls:
            if not (content or "").strip():
                raise HostError("nvidia empty content", "empty")
            answer = content.strip()
            proof = None
            if isinstance(decision, dict) and decision.get("ok"):
                from .msaren import release

                answer, proof = release(answer, decision)
            out: dict[str, Any] = {"ok": True, "answer": answer, "model": tag, "tools": used}
            if proof is not None:
                out["msaren"] = proof
            return out
        messages.append({
            "role": "assistant",
            "content": content or "",
            "tool_calls": [
                {
                    "id": f"call_{i}",
                    "type": "function",
                    "function": {"name": call["name"], "arguments": json.dumps(call["arguments"])},
                }
                for i, call in enumerate(calls)
            ],
        })
        for i, call in enumerate(calls):
            used.append(call["name"])
            try:
                stub = _run_call(call["name"], _args(call["arguments"]), lanterns)
            except ToolError as exc:
                raise HostError(exc.reason, exc.shape) from exc
            messages.append({"role": "tool", "tool_call_id": f"call_{i}", "content": stub})
    raise HostError("tool round limit", "outside_subset")


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="Meld lab tools through NVIDIA NIM")
    ap.add_argument("prompt", nargs="?", default="Which lab tool quotes a price?")
    ap.add_argument("--model", default=None)
    ap.add_argument(
        "--option",
        action="append",
        default=None,
        help="One choice as id=label or id=label@weight. Repeat for each choice.",
    )
    args = ap.parse_args(argv)
    from .host import _parse_option

    result = meld(
        args.prompt,
        model=args.model,
        options=[_parse_option(raw) for raw in args.option] if args.option else None,
    )
    if result.get("msaren"):
        print(json.dumps({"msaren": result["msaren"]}))
    print(result["answer"])
    if result["tools"]:
        print("tools: " + ", ".join(result["tools"]))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
