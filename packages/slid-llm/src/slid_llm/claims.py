"""Words and numbers the public guide must never put in front of a visitor.

The earlier benchmark total was withdrawn on 2026-11-26 and Mosaic has only
one early test (a single file of encyclopedia text), so the guide must not
quote the withdrawn numbers, rank us against other compressors, or promise a
saving on logs or telemetry.
"""

from __future__ import annotations

import re

# Source text (site pages, llms.txt) that must never become guide knowledge.
BANNED_SOURCE = re.compile(
    r"silesia|tnssrc|43[,.]?72|51[,.]?498|\b\d+(?:\.\d+)?\s?:\s?1\b|lab-measured|#1\b|world record",
    re.I,
)

# Things a model answer must not contain.
BANNED_ANSWER = re.compile(
    r"43[,.]?724|43\.72|51[,.]?498|world record|best (?:compressor )?in the world"
    r"|beats? (?:xz|zstd|gzip|brotli|bzip2|zpaq)|#1\b|number one"
    r"|5\.3\s?(?:x|times)|enwik|wikipedia",
    re.I,
)

_TELEMETRY = re.compile(r"\b(?:logs?|telemetry|metrics?|event streams?|traces?)\b", re.I)
_SAVING = re.compile(
    r"\d\s?%|\d+(?:\.\d+)?\s?(?:x|times)\b|\d+(?:\.\d+)?\s?(?:to|:)\s?1\b|\d+(?:\.\d+)?\s?(?:percent|fold)",
    re.I,
)
_HEDGE = re.compile(
    r"\b(?:not|no|never|haven'?t|hasn'?t|isn'?t|can'?t|cannot|don'?t|won'?t|unknown|yet|unless|if|might|may|could|depends?)\b",
    re.I,
)


def violates_claims(answer: str) -> bool:
    """True when an answer quotes a banned number or promises a telemetry saving."""
    if BANNED_ANSWER.search(answer):
        return True
    for sentence in re.split(r"(?<=[.!?])\s+|\n+", answer):
        if _TELEMETRY.search(sentence) and _SAVING.search(sentence) and not _HEDGE.search(sentence):
            return True
    return False
