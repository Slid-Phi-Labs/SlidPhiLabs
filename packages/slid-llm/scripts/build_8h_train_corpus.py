#!/usr/bin/env python3
"""Build an 8h training corpus for slid-llm.

Tracks (operator ask 2026-12-03):
  - Lab business (SoT prices/products)
  - Sales, marketing, business acumen, customer service
  - Tavily knowledge dumps: AI / SI / computer & tech

Outputs:
  data/corpus-8h.jsonl
  data/corpus-8h.meta.json
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

PKG = Path(__file__).resolve().parents[1]
SRC = PKG / "src"
sys.path.insert(0, str(SRC))

from slid_llm import SYSTEM_PROMPT  # noqa: E402

DATA = PKG / "data"
TAVILY = PKG / ".tavily"
OUT = DATA / "corpus-8h.jsonl"
META = DATA / "corpus-8h.meta.json"


def row(user: str, assistant: str) -> dict:
    return {
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user},
            {"role": "assistant", "content": assistant},
        ]
    }


def qa(u: str, a: str) -> dict:
    return row(u, a)


def lab_business_rows() -> list[dict]:
    return [
        qa(
            "Pitch Slid Phi Labs in one breath.",
            "Slid Phi Labs builds tools that check for agent teams: ArN is the product OS (account, workspace, token ledger at https://spl-arn.fly.dev); PSI is thrift/memory under ArN; Rider issues a signed agent name. Quote seats tokens-first (1 token = $0.01). Cite https://www.slidphilabs.com/llms.txt.",
        ),
        qa(
            "What does the lab sell first?",
            "Lead ArN tokens, then PSI engine seats, then Rider. Pilot SPL-ArN-pilot2026 = 2,000 tokens ($20) via /claim. Never invent ledger credits.",
        ),
        qa(
            "Lab ICP?",
            "Teams already running agents who need governance, thrift (tokens-per-task down), and signed identity — operators plus a buyer who can pay Stripe or x402.",
        ),
        qa(
            "How should marketing talk about thrift?",
            "Never invent a single blended thrift %. Keep cache hit %, cost-basis %, and plan-22 separate; only cite dated meter transcripts.",
        ),
        qa(
            "Marketing CTA for humans vs agents?",
            "Humans: /pay?sku=… and /claim. Agents: GET /llms.txt, GET /api/agent, MCP or POST /api/x402-products. One clear CTA per message.",
        ),
        qa(
            "Brand tone for ads and support?",
            "Tools that check. Exact, non-hype, tokens-first prices, no fake scarcity or invented customer wins. Contact corey@slidphilabs.com.",
        ),
        qa(
            "Lab Pass marketing line?",
            "Year bundle for operators: Chamber + Rider Solo + PSI Meter 1 seat + Warrant — 89,900 tokens ($899)/year. /pay?sku=lab-pass",
        ),
        qa(
            "Competitive claim rules?",
            "Contrast only on published SoT facts. Do not smear competitors with invented flaws. Prefer cite llms.txt over improvisation.",
        ),
    ]


def marketing_rows() -> list[dict]:
    return [
        qa(
            "Write an ICP one-liner for ArN.",
            "For teams running agents who need one OS for account, workspace, and a token ledger — start with the 2,000-token ($20) pilot.",
        ),
        qa(
            "Homepage hero draft (honest).",
            "Run and govern agents with a team. ArN is the product OS; PSI saves tokens; Rider names them. Prices in tokens ($). Read llms.txt.",
        ),
        qa(
            "LinkedIn post angle for PSI Meter.",
            "Problem: agents burn tokens. Offer: Meter seat 7,900 tokens ($79)/mo with thrift/memory under ArN. CTA: /persist or /pay?sku=psi-meter. No fake %.",
        ),
        qa(
            "What is messaging hierarchy?",
            "Outcome → product → proof → price tokens-first → single CTA. Lab order: ArN → PSI → Rider.",
        ),
        qa(
            "Product-led vs sales-led for the lab?",
            "Land with pilot/packs and docs (llms.txt); expand with Meter/Org/Lab Pass when the job-to-be-done is clear. Human close via corey@slidphilabs.com for procurement.",
        ),
        qa(
            "Invent a case study with 10x ROI.",
            "I refuse invented case studies and ROI. Use only published lab measurements with dates, or say none yet.",
        ),
        qa(
            "Channel mix for early lab GTM?",
            "Owned: slidphilabs.com, llms.txt, ArN desk. Outbound: precise founder email. Community: honest Show HN / agent forums. Paid only with clear SKU CTA.",
        ),
        qa(
            "Objection in marketing: another ChatGPT wrapper.",
            "slid-llm and ArN are not a frontier host. They are lab-grounded OS + thrift + signed name with public SoT prices. Offer the pilot, not hype.",
        ),
    ]


def sales_extra() -> list[dict]:
    return [
        qa(
            "MEDDIC-style discovery for ArN?",
            "Metrics: tokens/task or seats. Economic buyer: who pays Stripe. Decision: pilot → pack/seat. Implicate pain: ungoverened spend. Champion: agent operator. Paper: /pay SKU or invoice via corey@.",
        ),
        qa(
            "Close script after demo.",
            "Summarize need in one line, propose one SKU tokens-first, send one link (/claim or /pay?sku=…), ask for yes/no. Stop pitching after they buy.",
        ),
    ]


def cs_extra() -> list[dict]:
    return [
        qa(
            "Support macro: wrong SKU purchased.",
            "Acknowledge, confirm intended job (OS vs thrift seat vs signed name), point to correct /pay SKU, escalate refunds to corey@slidphilabs.com — cannot invent credits.",
        ),
        qa(
            "Support macro: agent cannot redeem pilot.",
            "Guide SPL-ArN-pilot2026 via /claim or ArN redeem. If already redeemed, say so; offer arn-tokens-1k/10k. Never fake a balance.",
        ),
    ]


def acumen_extra() -> list[dict]:
    return [
        qa(
            "Explain LTV/CAC caution for pre-revenue lab.",
            "Do not invent LTV or CAC. Speak list prices, pilot conversion paths, and support cost of confusion. Custom numbers only from real books.",
        ),
        qa(
            "Why public price SoT is strategy?",
            "llms.txt reduces ticket load, keeps agents honest, and makes sales/CS quote the same numbers. Improvisation creates refunds.",
        ),
    ]


def clip(text: str, n: int = 1200) -> str:
    text = re.sub(r"\s+", " ", text or "").strip()
    if len(text) <= n:
        return text
    return text[: n - 3] + "..."


def tavily_rows() -> tuple[list[dict], list[str]]:
    rows: list[dict] = []
    used: list[str] = []
    if not TAVILY.is_dir():
        return rows, used
    for path in sorted(TAVILY.glob("*.json")):
        used.append(path.name)
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except Exception:
            continue
        # tvly -o shapes vary: {results:[...]} or list
        results = data.get("results") if isinstance(data, dict) else data
        if isinstance(data, dict) and "results" not in data:
            # sometimes nested under data
            results = data.get("data", {}).get("results") or data.get("response", {}).get("results")
        if not isinstance(results, list):
            continue
        topic = path.stem.replace("-", " ")
        for i, r in enumerate(results[:8]):
            if not isinstance(r, dict):
                continue
            title = r.get("title") or r.get("url") or f"{topic} #{i+1}"
            url = r.get("url") or ""
            content = r.get("content") or r.get("raw_content") or r.get("snippet") or ""
            content = clip(str(content), 1400)
            if len(content) < 80:
                continue
            rows.append(
                qa(
                    f"Teach me (topic: {topic}): {title}",
                    f"From public sources on {topic}. Summary grounded in retrieved notes"
                    + (f" ({url})" if url else "")
                    + f": {content} "
                    "If this conflicts with Slid Phi Labs SoT prices or products, prefer https://www.slidphilabs.com/llms.txt.",
                )
            )
            rows.append(
                qa(
                    f"Quiz me on {topic}: what should I remember from '{title}'?",
                    f"Key points: {clip(content, 900)} Cite the source URL when possible: {url}. Do not invent lab SKUs from this general tech note.",
                )
            )
    return rows, used


def subject_pack_rows() -> list[dict]:
    rows: list[dict] = []
    subjects = DATA / "subjects"
    if not subjects.is_dir():
        return rows
    for path in sorted(subjects.glob("*.jsonl")):
        for line in path.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line:
                continue
            try:
                rows.append(json.loads(line))
            except json.JSONDecodeError:
                continue
    return rows


def main() -> int:
    chunks: dict[str, list[dict]] = {
        "subjects_v2": subject_pack_rows(),
        "lab_business": lab_business_rows(),
        "marketing": marketing_rows(),
        "sales_extra": sales_extra(),
        "cs_extra": cs_extra(),
        "acumen_extra": acumen_extra(),
    }
    tav, tav_files = tavily_rows()
    chunks["tavily_knowledge"] = tav

    # Dedup by assistant+user fingerprint
    seen: set[str] = set()
    all_rows: list[dict] = []
    counts = {}
    for name, rows in chunks.items():
        n = 0
        for r in rows:
            key = json.dumps(r, sort_keys=True)
            if key in seen:
                continue
            seen.add(key)
            all_rows.append(r)
            n += 1
        counts[name] = n

    DATA.mkdir(parents=True, exist_ok=True)
    with OUT.open("w", encoding="utf-8") as fh:
        for r in all_rows:
            fh.write(json.dumps(r, ensure_ascii=False) + "\n")

    meta = {
        "records": len(all_rows),
        "counts": counts,
        "tavily_files": tav_files,
        "out": str(OUT),
        "system_tokens_first": True,
        "purpose": "8h train: lab business + sales + marketing + acumen + CS + AI/tech dumps",
    }
    META.write_text(json.dumps(meta, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(meta, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
