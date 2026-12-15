"""Rebuild src/slid_llm/guide_data/pages.json from the site's own files.

Run from anywhere inside the SlidPhiLabs repo:

    python packages/slid-llm/scripts/build_guide_knowledge.py

Reads docs/site pages and llms.txt, drops anything the guide must not repeat
(see slid_llm/claims.py), and writes short chunks with their page address.
"""

from __future__ import annotations

import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

HERE = Path(__file__).resolve()
PKG = HERE.parents[1]
sys.path.insert(0, str(PKG / "src"))

from slid_llm.claims import BANNED_SOURCE  # noqa: E402

SITE = "https://www.slidphilabs.com"
ROOT = next(p for p in HERE.parents if (p / "docs" / "site" / "llms.txt").is_file())
DOCS = ROOT / "docs" / "site"

PAGES = [
    ("pcc/mosaic/index.html", "/pcc/mosaic", "PCC: Mosaic"),
    ("pps/index.html", "/pps", "PCC: Mosaic summary"),
    ("box.html", "/box", "Try PCC or Chamber for 24 hours"),
    ("trustream.html", "/trustream", "TRUSTREAM, the log compressor"),
    ("cuni.html", "/cuni", "CuNi"),
    ("chamber.html", "/chamber", "Chamber"),
    ("lab-pass.html", "/lab-pass", "Lab Pass"),
    ("contact.html", "/contact", "Contact"),
]
BLOCKS = {"h1", "h2", "h3", "h4", "p", "li", "summary", "dt", "dd", "figcaption", "blockquote"}
SKIP = {"script", "style", "svg", "head", "nav", "header", "footer", "noscript", "template"}
MAX_CHUNK = 650
# Lab shorthand, other products, and sales talk the guide should not repeat.
QUALITY_DROP = re.compile(
    r"\bCoS\b|smoke|CUNI_[A-Z_]+|require-PASS|Merkle|onchain|Agent[ -]Rider|\bRider\b|AwLPay|Tollkeeper|"
    r"evidence layer|blockchain|dramatically|cost cliff|lawyers|\bSIEM\b|Honesty:",
    re.I,
)
DOOR = re.compile(r"\|\s*Door \d\s*\|\s*")
LLMS_TOPICS = re.compile(r"cuni|chamber|trustream|compress|mosaic|lab pass|contact|mcp|npm", re.I)


class Blocks(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.out: list[str] = []
        self._buf: list[str] = []
        self._skip = 0
        self._depth = 0

    def handle_starttag(self, tag, attrs):
        if tag in SKIP:
            self._skip += 1
        elif tag in BLOCKS:
            self._flush()
            self._depth += 1

    def handle_endtag(self, tag):
        if tag in SKIP:
            self._skip = max(0, self._skip - 1)
        elif tag in BLOCKS:
            self._flush()
            self._depth = max(0, self._depth - 1)

    def handle_data(self, data):
        if not self._skip:
            self._buf.append(data)

    def _flush(self):
        text = re.sub(r"\s+", " ", "".join(self._buf)).strip()
        self._buf = []
        if len(text) > 25:
            self.out.append(text)


def chunks_from(blocks: list[str]) -> list[str]:
    out, cur = [], ""
    for block in blocks:
        block = DOOR.sub("| ", block)
        if BANNED_SOURCE.search(block) or QUALITY_DROP.search(block):
            continue
        if cur and len(cur) + len(block) + 1 > MAX_CHUNK:
            out.append(cur)
            cur = ""
        cur = (cur + " " + block).strip()
    if cur:
        out.append(cur)
    return out


def build_entries() -> list[dict[str, str]]:
    entries = []
    for rel, path, title in PAGES:
        file = DOCS / rel
        if not file.is_file():
            print("missing", rel)
            continue
        parser = Blocks()
        parser.feed(file.read_text(encoding="utf-8"))
        seen: set[str] = set()
        blocks = [b for b in parser.out if not (b in seen or seen.add(b))]
        for i, text in enumerate(chunks_from(blocks)):
            entries.append({"id": f"{path.strip('/').replace('/', '-') or 'home'}-{i}", "title": title, "url": SITE + path, "text": text})
    llms = (DOCS / "llms.txt").read_text(encoding="utf-8")
    for i, match in enumerate(re.finditer(r"^Q: (.+)\nA: (.+)$", llms, re.M)):
        q, a = match.group(1).strip(), match.group(2).strip()
        text = f"{q} {a}"
        if BANNED_SOURCE.search(text) or QUALITY_DROP.search(text) or not LLMS_TOPICS.search(text):
            continue
        entries.append({"id": f"llms-{i}", "title": q, "url": SITE + "/llms.txt", "text": text[:MAX_CHUNK]})
    return entries


def main() -> int:
    entries = build_entries()
    target = PKG / "src" / "slid_llm" / "guide_data" / "pages.json"
    target.write_text(json.dumps(entries, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"wrote {len(entries)} chunks to {target.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
