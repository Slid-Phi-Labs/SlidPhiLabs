#!/usr/bin/env python3
"""Offline smoke: locked prices present in SYSTEM_PROMPT, Modelfile, and priced QAs."""

from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from slid_llm import SYSTEM_PROMPT, __version__
from slid_llm.corpus import priced_lab_qas


NEEDLES = ("$79", "$790", "$199", "$990", "$899", "$0.25", "on sale", "ArN", "SPL-ArN-pilot2026")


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
    if stale:
        print("FAIL stale:", ", ".join(stale))
        return 1
    print(f"ok slid-llm {__version__} price smoke")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
