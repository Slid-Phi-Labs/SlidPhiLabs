"""Ranking + draft assembly for lab-genius. Stdlib only."""
from __future__ import annotations

import json
import os
import re
from pathlib import Path

REFUSED = re.compile(
    r"surprise fee|no hidden|nothing shady|trust us|honest pricing|not trying to|no tricks|we'?re not|guaranteed|#1|world-first|\bbest\b|revolutionary",
    re.I,
)


def load_priority(home: Path) -> dict:
    with open(home / "priority.json", encoding="utf-8") as f:
        return json.load(f)


def load_pricing_math(lab_root: Path) -> dict:
    path = lab_root / "docs" / "site" / "pricing.json"
    if not path.exists():
        return {}
    with open(path, encoding="utf-8") as f:
        data = json.load(f)
    return data.get("math", {})


def resolve_price(product: dict, math: dict) -> str:
    """Prefer priority plain text; cross-check math key when present."""
    plain = product.get("price_plain") or ""
    key = product.get("price_key")
    if key and key in math:
        val = math[key]
        return plain or ("$%s" % val)
    return plain


def score_product(product: dict) -> float:
    weight = float(product.get("weight", 0))
    readiness = float(product.get("readiness", 0))
    gaps = product.get("gaps") or []
    gap_boost = min(len(gaps) * 0.15, 1.0) * 0.03
    return weight * readiness + gap_boost


def rank_products(book: dict) -> list[dict]:
    products = list(book.get("products") or [])
    scored = []
    for p in products:
        item = dict(p)
        item["_score"] = score_product(p)
        scored.append(item)
    scored.sort(key=lambda x: x["_score"], reverse=True)
    return scored


def pick_artifact_type(product: dict, slot: int, types: list[dict]) -> dict:
    """Rotate artifact types; prefer show-hn-reply for PSI slot 0."""
    if not types:
        return {"id": "ad", "label": "Short ad", "max_chars": 500}
    if product.get("id") == "psi-meter" and slot == 0:
        for t in types:
            if t.get("id") == "show-hn-reply":
                return t
    return types[slot % len(types)]


def lint_text(text: str, banned: list[str]) -> list[str]:
    flags: list[str] = []
    hit = REFUSED.search(text or "")
    if hit:
        flags.append("refused phrase: %s" % hit.group(0).lower())
    low = (text or "").lower()
    for word in banned or []:
        if word and word.lower() in low:
            flags.append("banned word: %s" % word)
    if re.search(r"\bTODO\b|lorem ipsum|\[insert", text or "", re.I):
        flags.append("placeholder text")
    return flags


def build_draft(product: dict, artifact: dict, price: str) -> tuple[dict, str]:
    """Return (meta, body) for one marketing artifact."""
    claims = product.get("claims") or []
    claim_refs = ",".join(str(i) for i in range(min(3, len(claims))))
    art_id = artifact.get("id", "ad")
    buyer = product.get("buyer", "Buyer")
    job = product.get("job", "finish the job")
    mechanism = product.get("mechanism", "")
    outcome = product.get("outcome", "")
    action = product.get("action", "Buy")
    name = product.get("name", product.get("id", ""))
    checkout = product.get("checkout", "https://www.slidphilabs.com")

    if art_id == "landing":
        body = (
            "# " + name + "\n\n"
            + buyer + ", " + job + ".\n\n**Mechanism.** " + mechanism
            + "\n\n**Outcome.** " + outcome
            + "\n\n**Price.** " + price
            + "\n\n**Action.** [" + action + "](" + checkout + ")\n"
        )
    elif art_id == "outreach":
        body = (
            "Subject: " + name + " - " + job + "\n\n"
            + "Hi - short note for teams that " + job + ".\n\n"
            + mechanism + "\n\n"
            + outcome + "\n\nPrice: " + price
            + "\nIf useful: " + checkout
            + "\n- Slid Phi Labs (lab-genius draft)\n"
        )
    elif art_id == "show-hn-reply":
        body = (
            "Thanks for looking. " + name + " is " + mechanism
            + "\n\nSeats: " + price + ". Checkout: " + checkout
            + "\n\n(Draft reply seed - owner posts manually.)\n"
        )
    else:
        body = (
            name + ".\n" + mechanism + "\n" + outcome
            + "\n" + price + " -> " + checkout + "\n"
        )

    max_chars = int(artifact.get("max_chars") or 2000)
    if len(body) > max_chars:
        body = body[: max(0, max_chars - 20)].rstrip() + "\n...[trimmed]\n"

    channels = product.get("channels") or ["lab-blog"]
    channel = channels[0] if channels else "lab-blog"
    meta = {
        "product": product.get("id"),
        "artifact": art_id,
        "channel": channel,
        "claim_refs": "[%s]" % claim_refs if claim_refs else "[]",
        "price": price,
        "status": "draft",
        "seat": "lab-genius",
    }
    return meta, body


def critic(book: dict, meta: dict, body: str, products_by_id: dict) -> list[str]:
    flags = lint_text(body, book.get("banned_words") or [])
    pid = meta.get("product")
    product = products_by_id.get(pid)
    if not product:
        flags.append("unknown product: %s" % pid)
        return flags
    claims = product.get("claims") or []
    refs_raw = str(meta.get("claim_refs") or "").strip()
    if refs_raw in ("", "[]"):
        if claims:
            flags.append("no claim_refs")
        refs = []
    else:
        refs = [r.strip() for r in refs_raw.strip("[]").split(",") if r.strip()]
        for r in refs:
            if not r.isdigit() or int(r) >= len(claims):
                flags.append("bad claim_ref %r" % r)
    plain = product.get("price_plain") or meta.get("price") or ""
    money = re.findall(r"\$[0-9]+(?:\.[0-9]+)?", body)
    for m in re.findall(r"\$[0-9]+(?:\.[0-9]+)?", plain):
        if m not in body and len(money) < 2:
            if m not in (meta.get("price") or ""):
                flags.append("price token missing: %s" % m)
            elif m not in body:
                flags.append("price token missing: %s" % m)
    return flags
