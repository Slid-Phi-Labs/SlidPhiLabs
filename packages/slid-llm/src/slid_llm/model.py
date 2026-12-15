"""One call to a chat model that speaks the common OpenAI-style chat format.

Works with a self-hosted Ollama, vLLM, NVIDIA's hosted free tier, or any paid
provider with the same format. The key (if any) is read from the server's
environment and is never sent to the browser.

    SLID_LLM_URL       base address, e.g. http://127.0.0.1:11434 or https://host/v1
    SLID_LLM_MODEL     model name (default: slid-llm)
    SLID_LLM_API_KEY   optional bearer key
"""

from __future__ import annotations

import json
import os
import urllib.error
import urllib.request
from dataclasses import dataclass
from typing import Any

from . import DEFAULT_OLLAMA_TAG


class ModelError(RuntimeError):
    """The model could not be reached or gave an unusable reply."""


@dataclass(frozen=True)
class ModelConfig:
    url: str
    model: str = DEFAULT_OLLAMA_TAG
    api_key: str = ""
    timeout: float = 25.0

    @property
    def endpoint(self) -> str:
        base = self.url.rstrip("/")
        return base + "/chat/completions" if base.endswith("/v1") else base + "/v1/chat/completions"


def config_from_env(env: dict[str, str] | None = None) -> ModelConfig | None:
    env = os.environ if env is None else env
    url = (env.get("SLID_LLM_URL") or "").strip()
    if not url:
        return None
    return ModelConfig(
        url=url,
        model=(env.get("SLID_LLM_MODEL") or DEFAULT_OLLAMA_TAG).strip(),
        api_key=(env.get("SLID_LLM_API_KEY") or "").strip(),
    )


def estimate_tokens(text: str) -> int:
    return max(1, len(text) // 4)


def complete(config: ModelConfig, messages: list[dict[str, str]], *, max_tokens: int = 350, temperature: float = 0.2) -> tuple[str, int]:
    """Return (answer text, tokens used). Raises ModelError on any failure."""
    body = {"model": config.model, "messages": messages, "max_tokens": max_tokens, "temperature": temperature, "stream": False}
    headers = {"Content-Type": "application/json", "Accept": "application/json"}
    if config.api_key:
        headers["Authorization"] = "Bearer " + config.api_key
    req = urllib.request.Request(config.endpoint, data=json.dumps(body).encode("utf-8"), headers=headers, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=config.timeout) as resp:
            payload: Any = json.loads(resp.read(1_000_000).decode("utf-8"))
    except urllib.error.HTTPError as exc:
        raise ModelError(f"model HTTP {exc.code}") from exc  # body left out: it can echo request details
    except (urllib.error.URLError, TimeoutError, OSError, ValueError) as exc:
        raise ModelError("model unreachable") from exc
    try:
        text = payload["choices"][0]["message"]["content"]
    except (KeyError, IndexError, TypeError) as exc:
        raise ModelError("model reply had no answer") from exc
    if not isinstance(text, str) or not text.strip():
        raise ModelError("model reply was empty")
    usage = payload.get("usage") if isinstance(payload, dict) else None
    used = 0
    if isinstance(usage, dict):
        try:
            used = int(usage.get("total_tokens") or 0)
        except (TypeError, ValueError):
            used = 0
    if not used:
        used = sum(estimate_tokens(m["content"]) for m in messages) + estimate_tokens(text)
    return text.strip(), used
