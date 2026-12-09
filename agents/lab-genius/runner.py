"""Lab Genius - autonomous marketing cycle for Slid Phi Labs.

Draft-default. Never publishes, spends, or posts to HN/Fly/Stripe.
Home override: LAB_GENIUS_HOME. Lab root override: SLIDPHI_LAB_ROOT.
"""
from __future__ import annotations

import json
import os
import sys
import time
import uuid
from pathlib import Path

HOME = Path(os.environ.get("LAB_GENIUS_HOME") or Path(__file__).resolve().parent)
LAB_ROOT = Path(os.environ.get("SLIDPHI_LAB_ROOT") or HOME.parent.parent)
sys.path.insert(0, str(HOME))
sys.path.insert(0, str(LAB_ROOT / "agents"))

import brain  # noqa: E402

try:
    from common import tavily  # type: ignore
except ImportError:
    tavily = None


def _p(*parts):
    path = HOME.joinpath(*parts)
    path.parent.mkdir(parents=True, exist_ok=True)
    return path


def ledger(action, subject, **extra):
    row = {
        "ts": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "seat": "lab-genius",
        "action": action,
        "subject": subject,
        **extra,
    }
    f = open(_p("ledger.jsonl"), "a", encoding="utf-8")
    f.write(json.dumps(row) + "\n")
    f.close()


def observatory(event, **fields):
    row = {
        "ts": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "event": event,
        **fields,
    }
    f = open(_p("observatory.jsonl"), "a", encoding="utf-8")
    f.write(json.dumps(row) + "\n")
    f.close()


def write_text(path, text):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text if text.endswith("\n") else text + "\n", encoding="utf-8")


def write_json(path, data):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")


def cmd_status(_argv):
    book = brain.load_priority(HOME)
    ranked = brain.rank_products(book)
    drafts = list(_p("drafts").glob("*.md")) if (_p("drafts")).exists() else []
    # _p creates parent; drafts dir may be empty
    drafts = list(Path(HOME / "drafts").glob("*.md")) if (HOME / "drafts").exists() else []
    queue = list(Path(HOME / "queue").glob("*.json")) if (HOME / "queue").exists() else []
    print("lab-genius status")
    print("  home:", HOME)
    print("  products:", len(book.get("products") or []))
    print("  drafts:", len(drafts))
    print("  queue:", len(queue))
    print("  top ranks:")
    for p in ranked[:5]:
        print(
            "   - %s score=%.1f price=%s gaps=%s"
            % (p.get("id"), p.get("_score", 0), p.get("price_plain"), p.get("gaps"))
        )
    return 0


def cmd_scout(argv):
    query = " ".join(argv[2:]) if len(argv) > 2 else (
        "AI agent memory FinOps persistent context token cost reduction 2026"
    )
    note_path = _p("cycles", "scout-%s.md" % time.strftime("%Y%m%dT%H%M%SZ", time.gmtime()))
    lines = ["# Scout", "", "Query: %s" % query]
    ok = False
    text = ""
    if tavily is None:
        lines.append("Tavily module missing - local priority book only.")
        ok = False
    else:
        ok, text = tavily.search(query, note="lab-genius", max_results=5)
        lines.append(text if ok else ("scout failed: %s" % text))
    write_text(note_path, "\n".join(lines))
    ledger("scout", query[:120], ok=ok, path=str(note_path))
    observatory("scout", ok=ok, query=query[:120])
    print(note_path)
    print("\n".join(lines[:40]))
    return 0 if ok or tavily is None else 1


def cmd_rank(_argv):
    book = brain.load_priority(HOME)
    math = brain.load_pricing_math(LAB_ROOT)
    ranked = brain.rank_products(book)
    out = []
    for p in ranked:
        out.append(
            {
                "id": p.get("id"),
                "_score": p.get("_score"),
                "gaps": p.get("gaps"),
                "channels": p.get("channels"),
                "price": brain.resolve_price(p, math),
            }
        )
    path = _p("cycles", "rank-%s.json" % time.strftime("%Y%m%dT%H%M%SZ", time.gmtime()))
    write_json(path, {"ranked": out})
    ledger("rank", str(path))
    print(path)
    for row in out[:8]:
        print(row)
    return 0


def _products_by_id(book):
    return {p.get("id"): p for p in (book.get("products") or [])}


def cmd_cycle(argv):
    """Autonomous batch: rank -> draft top N -> critic -> queue."""
    n = 4
    if len(argv) >= 3 and argv[2].isdigit():
        n = max(1, min(12, int(argv[2])))
    book = brain.load_priority(HOME)
    math = brain.load_pricing_math(LAB_ROOT)
    ranked = brain.rank_products(book)
    types = book.get("artifact_types") or []
    by_id = _products_by_id(book)
    stamp = time.strftime("%Y%m%dT%H%M%SZ", time.gmtime())
    cycle_id = "cycle-%s" % stamp
    results = []

    for i, product in enumerate(ranked[:n]):
        artifact = brain.pick_artifact_type(product, i, types)
        price = brain.resolve_price(product, math)
        meta, body = brain.build_draft(product, artifact, price)
        flags = brain.critic(book, meta, body, by_id)
        draft_id = "%s-%s-%s" % (
            product.get("id"),
            artifact.get("id"),
            uuid.uuid4().hex[:8],
        )
        head = "---\n" + "".join("%s: %s\n" % (k, v) for k, v in meta.items()) + "---\n"
        write_text(_p("drafts", draft_id + ".md"), head + body)
        status = "queued" if not flags else "needs-fix"
        item = {
            "id": draft_id,
            "cycle": cycle_id,
            "product": product.get("id"),
            "artifact": artifact.get("id"),
            "score": round(float(product.get("_score", 0)), 2),
            "price": price,
            "checkout": product.get("checkout"),
            "channels": product.get("channels"),
            "claims": product.get("claims"),
            "gaps": product.get("gaps"),
            "status": status,
            "flags": flags,
            "draft": "drafts/%s.md" % draft_id,
            "next_owner": (
                "Approve then hand to AdSwarm publish, or edit and re-cycle."
                if status == "queued"
                else "Fix critic flags, then approve."
            ),
        }
        write_json(_p("queue", draft_id + ".json"), item)
        results.append(item)
        ledger("draft", draft_id, status=status, product=product.get("id"))

    plan_lines = [
        "# Lab Genius cycle %s" % cycle_id,
        "",
        "Autonomous draft batch for Slid Phi Labs success. **Draft only.**",
        "",
        "| id | product | artifact | status | price |",
        "|----|---------|----------|--------|-------|",
    ]
    for r in results:
        plan_lines.append(
            "| `%s` | %s | %s | %s | %s |"
            % (r["id"], r["product"], r["artifact"], r["status"], r["price"])
        )
    plan_lines.append("")
    plan_lines.append("## Next")
    for r in results:
        plan_lines.append("- %s" % r["next_owner"])
    write_text(_p("cycles", cycle_id + ".md"), "\n".join(plan_lines))
    ledger("cycle", cycle_id, n=n, queued=sum(1 for r in results if r["status"] == "queued"),
           needs_fix=sum(1 for r in results if r["status"] == "needs-fix"))
    observatory("cycle", cycle=cycle_id, n=n)
    print(cycle_id)
    print("plan:")
    print("\n".join(plan_lines))
    return 0


def cmd_critic(argv):
    if len(argv) < 3:
        print("use: critic <draft_id>")
        return 1
    draft_id = argv[2]
    path = HOME / "drafts" / (draft_id + ".md")
    if not path.exists():
        print("missing draft")
        return 1
    text = path.read_text(encoding="utf-8")
    parts = text.split("---\n")
    meta = {}
    body = text
    if len(parts) >= 3:
        for line in parts[1].splitlines():
            if ":" in line:
                k, v = line.split(":", 1)
                meta[k.strip()] = v.strip()
        body = "---\n".join(parts[2:])
    book = brain.load_priority(HOME)
    flags = brain.critic(book, meta, body, _products_by_id(book))
    ledger("critic", draft_id, flags=flags)
    print(flags or ["ok"])
    return 0 if not flags else 1


def cmd_publish(_argv):
    ledger("publish-refused", "lab-genius has no publish path")
    print(
        "refused: lab-genius does not publish. Approve a queue item, then use agents/adswarm with an approval receipt."
    )
    return 1


def main(argv=None):
    argv = list(argv or sys.argv)
    if len(argv) < 2:
        print(
            "lab-genius - autonomous lab marketing (draft-default)\n"
            "  status\n"
            "  scout [query]\n"
            "  rank\n"
            "  cycle [N]     # draft top N products (default 4)\n"
            "  critic <id>\n"
            "  publish       # always refuses (use AdSwarm after approval)\n"
        )
        return 1
    cmd = argv[1]
    if cmd == "status":
        return cmd_status(argv)
    if cmd == "scout":
        return cmd_scout(argv)
    if cmd == "rank":
        return cmd_rank(argv)
    if cmd == "cycle":
        return cmd_cycle(argv)
    if cmd == "critic":
        return cmd_critic(argv)
    if cmd == "publish":
        return cmd_publish(argv)
    print("unknown command:", cmd)
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
