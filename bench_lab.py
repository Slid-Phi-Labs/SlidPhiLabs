#!/usr/bin/env python3
"""Lab betterment bench: prints name value lines for betterment_loop.py.

Metrics: lab_weighted + rest_mean from the evidence scoring module
(higher is better), and site_utf16_html = count of UTF-16 BOM html
files under docs/site (lower is better; encoding regression guard).
"""
import contextlib
import importlib.util
import io
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location(
    "lab_score", ROOT / "docs" / "lab-ledger" / "evidence" / "lab-score-2026-12-07.py"
)
mod = importlib.util.module_from_spec(spec)
with contextlib.redirect_stdout(io.StringIO()):
    spec.loader.exec_module(mod)

new = {k: (g, mod.dec7.get(k, v)) for k, (g, v) in mod.dec6.items()}
means, total = mod.score(new)
print(f"lab_weighted {total:.1f}")
print(f"rest_mean {means['Rest']:.1f}")

utf16 = 0
for p in (ROOT / "docs" / "site").rglob("*.html"):
    if "node_modules" in p.parts:
        continue
    try:
        if p.open("rb").read(2) in (b"\xff\xfe", b"\xfe\xff"):
            utf16 += 1
    except OSError:
        pass
print(f"site_utf16_html {utf16}")
