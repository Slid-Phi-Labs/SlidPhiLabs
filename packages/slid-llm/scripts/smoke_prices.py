#!/usr/bin/env python3
"""Offline smoke: tokens-first locked book in SYSTEM_PROMPT, Modelfile, priced QAs."""

from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from slid_llm import SYSTEM_PROMPT, __version__
from slid_llm.corpus import priced_lab_qas


NEEDLES = (
    "1 token = $0.01",
    "7,900 tokens",
    "79,000 tokens",
    "19,900 tokens",
    "99,000 tokens",
    "89,900 tokens",
    "25 tokens",
    "2,000 tokens",
    "1,000 tokens ($10)",
    "69,000 tokens ($690)",
    "1,200 tokens ($12)",
    "4,900 tokens ($49)",
    "800 tokens ($8)",
    "($79)",
    "on sale",
    "ArN",
    "CuNi",
    "Rider",
    "Warrant",
    "SPL-ArN-pilot2026",
    "slidphilabs.com/claim",
    "TEACHAiD is suspended",
)


def main() -> int:
    modelfile = (ROOT / "Modelfile").read_text(encoding="utf-8")
    blob = SYSTEM_PROMPT + modelfile + str(priced_lab_qas())
    missing = [n for n in NEEDLES if n not in blob]
    if missing:
        print("FAIL missing:", ", ".join(missing))
        return 1
    stale = []
    low = blob.lower()
    if "not on sale" in low:
        stale.append("not on sale")
    if "$25/seat" in blob:
        stale.append("$25/seat")
    # Dollars-alone Meter line without token count is a fail.
    if "PSI Meter is $79" in blob and "7,900 tokens" not in blob:
        stale.append("dollar-only Meter")
    if stale:
        print("FAIL stale:", ", ".join(stale))
        return 1
    if __version__ != "0.2.3":
        print(f"FAIL version {__version__} != 0.2.3")
        return 1
    print(f"ok slid-llm {__version__} tokens-first smoke")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
