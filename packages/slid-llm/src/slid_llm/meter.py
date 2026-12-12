"""ArN meter quote for the well. Same schema the gateway writes.

Schema arn.gateway.quote.v1. Peg 1 token = $0.01.
model.chat_base 5 + ceil(est/1000) * model.chat_per_1k 2.
This quotes. It does not invent a debit.
"""

from __future__ import annotations

import json
import os
import urllib.error
import urllib.request
from typing import Any

CHAT_BASE = 5
CHAT_PER_1K = 2
PEG_CENTS = 1
ARN_ORIGIN = os.environ.get("ARN_ORIGIN") or "https://spl-arn.fly.dev"


def estimate_tokens(text: str) -> int:
    return max(1, (len(text or "") + 3) // 4)


def tokens_label(arn_tokens: int) -> str:
    cents = int(arn_tokens) * PEG_CENTS
    return f"{int(arn_tokens)} tokens (${cents / 100:.2f})"


def quote_chat(prompt: str, *, model: str = "slid-llm") -> dict[str, Any]:
    est = estimate_tokens(prompt)
    cost = CHAT_BASE + max(1, (est + 999) // 1000) * CHAT_PER_1K
    return {
        "model": model,
        "est_prompt_tokens": est,
        "arn_tokens": cost,
        "probe": False,
        "schema": "arn.gateway.quote.v1",
        "label": tokens_label(cost),
    }


def live_balance(bearer: str) -> int:
    token = (bearer or "").strip()
    if token.lower().startswith("bearer "):
        token = token.split(" ", 1)[1].strip()
    if not token:
        raise PermissionError("account_required")
    req = urllib.request.Request(
        ARN_ORIGIN.rstrip("/") + "/api/tokens/balance",
        headers={"Authorization": f"Bearer {token}", "Accept": "application/json"},
        method="GET",
    )
    try:
        with urllib.request.urlopen(req, timeout=12) as resp:
            data = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        if exc.code in {401, 403}:
            raise PermissionError("account_required") from exc
        raise PermissionError("balance_unreachable") from exc
    except urllib.error.URLError as exc:
        raise PermissionError("balance_unreachable") from exc
    if not isinstance(data, dict) or "balance" not in data:
        raise PermissionError("balance_unreachable")
    return int(data["balance"])
