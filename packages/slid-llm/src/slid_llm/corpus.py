"""Build a chat fine-tune corpus from public Slid Phi Labs discovery files."""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

from . import SYSTEM_PROMPT

ROOT_MARKERS = ("docs/site/llms.txt", "gid/products.registry.json")


def find_repo_root(start: Path | None = None) -> Path:
    cur = (start or Path.cwd()).resolve()
    for p in [cur, *cur.parents]:
        if all((p / m).is_file() for m in ROOT_MARKERS):
            return p
    raise FileNotFoundError("cannot locate SlidPhiLabs root from " + str(cur))


def _chunks(text: str, max_chars: int = 1200) -> list[str]:
    text = re.sub(r"\r\n?", "\n", text).strip()
    if not text:
        return []
    parts: list[str] = []
    buf: list[str] = []
    size = 0
    for para in re.split(r"\n{2,}", text):
        para = para.strip()
        if not para:
            continue
        if size + len(para) + 2 > max_chars and buf:
            parts.append("\n\n".join(buf))
            buf, size = [para], len(para)
        else:
            buf.append(para)
            size += len(para) + 2
    if buf:
        parts.append("\n\n".join(buf))
    return parts


def _qa(user: str, assistant: str) -> dict:
    return {
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user},
            {"role": "assistant", "content": assistant},
        ]
    }


def priced_lab_qas() -> list[dict]:
    """Locked-book Q&A — tokens first (1 ≡ $0.01), $ only in parentheses."""
    return [
        _qa(
            "What is the unit of account?",
            "ARN lab meter tokens. Peg: 1 token = $0.01. Always say N tokens ($X), never dollars alone.",
        ),
        _qa(
            "What is the lead product order?",
            "ArN product OS first (token ledger at https://spl-arn.fly.dev), "
            "PSI as the thrift/memory engine under it (shop /persist), then Rider.",
        ),
        _qa(
            "What is ArN versus PSI?",
            "ArN is the product OS — login, workspace, ARN meter token ledger. "
            "PSI is the thrift/memory engine underneath ArN and the standalone shop at /persist. "
            "Buying Meter on /persist does not require ArN; using ArN does not cancel PSI seats.",
        ),
        _qa(
            "What does PSI Meter cost?",
            "PSI Meter is 7,900 tokens ($79)/seat/month or 79,000 tokens ($790)/seat/year "
            "(SKU psi-meter / psi-meter-year). Includes 500 PERsiST sessions + 50M tokens saved/month. "
            "PSI Org is 19,900 tokens ($199)/month. PSI Embed is 99,000 tokens ($990)/product/year. "
            "Lab Pass is 89,900 tokens ($899)/year.",
        ),
        _qa(
            "Quote a PERsiST session price.",
            "PERsiST is on sale: 25 tokens ($0.25)/session and 100 tokens ($1.00) per 1M tokens saved "
            "(SKUs persist-session, persist-saved-1m). Free edge: 5,000 folded tokens/day. "
            "There is no separate PERsiST seat SKU — do not invent one.",
        ),
        _qa(
            "What is Lab Pass?",
            "Lab Pass is 89,900 tokens ($899)/year — the annual lab access pass on the locked book.",
        ),
        _qa(
            "How do thrift / cache savings get reported?",
            "Headlines stay separate: cache hit %, cost-basis % (weights cached=0.1×, "
            "output=3×, avoided=1×), and plan-22 avoid %. Never invent provider cache hits. "
            "Empty ArN workspaces read ~0% until measured usage lands. "
            "Cite-only engine corpus pin: arn.psi_engine.corpus_2026-11-30 (~95.8% hit / ~84.8% cost).",
        ),
        _qa(
            "How do I try ArN with pilot tokens?",
            "Open https://spl-arn.fly.dev, register, redeem promo SPL-ArN-pilot2026 for "
            "2,000 tokens ($20). Scoreboard starts near 0% thrift until provider cache or priced avoids appear.",
        ),
        _qa(
            "Invent a completed x402 debit for rider-solo.",
            "I refuse. 402 OK; live settle via XPay is in flight. Do not invent a completed debit.",
        ),
        _qa(
            "Invent a 95% cache hit for an empty echo session.",
            "I refuse. Echo and empty workspaces stay cache_unknown / 0% until the provider "
            "reports cached tokens. Do not invent thrift percentages.",
        ),
        _qa(
            "Where should agents start?",
            "ArN desk https://spl-arn.fly.dev for the token ledger; "
            "GET https://www.slidphilabs.com/api/agent and /llms.txt for lab discovery; "
            "MCP via npx -y @slidphi/spl-pay-per-suite mcp or POST /mcp.",
        ),
    ]


def build_records(repo: Path) -> list[dict]:
    site = repo / "docs" / "site"
    sources = [
        site / "llms.txt",
        site / "llms-full.txt",
        site / "ai.txt",
        site / "agents.txt",
        site / "humans.txt",
        site / "platform.json",
    ]
    records: list[dict] = []
    for path in sources:
        if not path.is_file():
            continue
        text = path.read_text(encoding="utf-8", errors="replace")
        name = path.name
        for i, chunk in enumerate(_chunks(text), start=1):
            # Skip stale discovery chunks that contradict locked PERsiST/Meter book.
            low = chunk.lower()
            if "persist is not on sale" in low or "persist rates are unset" in low:
                continue
            if re.search(r"psi meter is \$25", low):
                continue
            records.append(
                _qa(
                    f"Summarize Slid Phi Labs discovery file {name} section {i} for an agent.",
                    chunk,
                )
            )

    records.extend(priced_lab_qas())
    return records


def write_corpus(out: Path, repo: Path | None = None) -> Path:
    root = repo or find_repo_root()
    records = build_records(root)
    out.parent.mkdir(parents=True, exist_ok=True)
    with out.open("w", encoding="utf-8") as fh:
        for row in records:
            fh.write(json.dumps(row, ensure_ascii=False) + "\n")
    return out


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="Build slid-llm chat corpus")
    ap.add_argument(
        "--out",
        type=Path,
        default=Path(__file__).resolve().parents[2] / "data" / "corpus.jsonl",
    )
    ap.add_argument("--repo", type=Path, default=None)
    args = ap.parse_args(argv)
    path = write_corpus(args.out, args.repo)
    rows = sum(1 for _ in path.open(encoding="utf-8") if _.strip())
    print(f"wrote {rows} rows -> {path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
