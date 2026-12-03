"""slid-llm betterment ×100 harness (scaffold).

Maps pass N → subject N corpus. Training is opt-in (--train) and defaults off.
Push / Fly / Ollama merge stay operator-gated.
"""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

from .curriculum import (
    CURRICULUM_PATH,
    DATA,
    PKG,
    build_pass_corpus,
    list_subjects,
    load_curriculum,
    subject_by_pass,
)

STATE_PATH = DATA / "betterment-x100-state.json"
JOURNAL = PKG / "BETTERMENT-100.md"


def _load_state() -> dict:
    if STATE_PATH.is_file():
        return json.loads(STATE_PATH.read_text(encoding="utf-8"))
    return {
        "version": 1,
        "completed_passes": [],
        "last_pass": None,
        "train_runs": [],
    }


def _save_state(state: dict) -> None:
    STATE_PATH.parent.mkdir(parents=True, exist_ok=True)
    STATE_PATH.write_text(json.dumps(state, indent=2) + "\n", encoding="utf-8")


def status() -> dict:
    cur = load_curriculum()
    state = _load_state()
    done = set(state.get("completed_passes") or [])
    return {
        "passes": cur["passes"],
        "subjects_on_disk": len(list_subjects(cur)),
        "curriculum": str(CURRICULUM_PATH),
        "completed": sorted(done),
        "remaining": [i for i in range(1, cur["passes"] + 1) if i not in done],
        "last_pass": state.get("last_pass"),
        "train_defaults": cur.get("train_defaults"),
        "picking_rule": cur.get("picking_rule"),
    }


def plan_pass(pass_n: int) -> dict:
    cur = load_curriculum()
    s = subject_by_pass(pass_n, cur)
    return {
        "pass": pass_n,
        "subject": {
            "id": s["id"],
            "slug": s["slug"],
            "title": s["title"],
            "family": s["family"],
            "sources": s.get("sources"),
            "seed_count": len(s.get("seeds", [])),
        },
        "actions": [
            "build pass corpus (subject + shared honesty core)",
            "optional: QLoRA continue with --train (operator GPU)",
            "journal line in BETTERMENT-100.md",
            "no push / no Fly / no merge unless exact-word go",
        ],
        "train_defaults": cur.get("train_defaults"),
    }


def run_pass(pass_n: int, *, train: bool = False, max_steps: int | None = None) -> dict:
    cur = load_curriculum()
    path, meta = build_pass_corpus(pass_n, curriculum=cur)
    result = {"pass": pass_n, "corpus": meta, "train": None}
    defaults = cur.get("train_defaults") or {}
    steps = max_steps if max_steps is not None else int(defaults.get("max_steps_per_pass", 20))

    if train:
        # Opt-in only. Uses existing train_qlora entry; continue from adapter dir if present.
        cmd = [
            sys.executable,
            "-m",
            "slid_llm.train_qlora",
            "--corpus",
            str(path),
            "--max-steps",
            str(steps),
        ]
        print("running:", " ".join(cmd))
        proc = subprocess.run(cmd, cwd=str(PKG))
        result["train"] = {"cmd": cmd, "returncode": proc.returncode, "max_steps": steps}
        if proc.returncode != 0:
            return result

    state = _load_state()
    if pass_n not in state["completed_passes"]:
        state["completed_passes"].append(pass_n)
    state["last_pass"] = {
        "pass": pass_n,
        "slug": meta["slug"],
        "at": datetime.now(timezone.utc).isoformat(),
        "trained": bool(train),
        "records": meta["records"],
    }
    if train:
        state.setdefault("train_runs", []).append(state["last_pass"])
    _save_state(state)

    # Append journal stub line if journal exists
    if JOURNAL.is_file():
        line = (
            f"\n- Pass {pass_n:03d} ({meta['slug']}): corpus {meta['records']} rows"
            f"{' + train '+str(steps)+' steps' if train else ' (corpus only)'}"
            f" — {datetime.now(timezone.utc).date()}\n"
        )
        JOURNAL.write_text(JOURNAL.read_text(encoding="utf-8") + line, encoding="utf-8")

    return result


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="slid-llm betterment ×100")
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("status", help="Progress + picking rule")
    p_plan = sub.add_parser("plan", help="Show plan for one pass")
    p_plan.add_argument("pass_n", type=int)
    p_run = sub.add_parser("pass", help="Build corpus for one pass; optional --train")
    p_run.add_argument("pass_n", type=int)
    p_run.add_argument("--train", action="store_true", help="Run QLoRA (GPU); default off")
    p_run.add_argument("--max-steps", type=int, default=None)
    p_list = sub.add_parser("subjects", help="List subjects")
    p_list.add_argument("--family", default=None)

    args = ap.parse_args(argv)

    if args.cmd == "status":
        print(json.dumps(status(), indent=2))
        return 0
    if args.cmd == "plan":
        print(json.dumps(plan_pass(args.pass_n), indent=2))
        return 0
    if args.cmd == "pass":
        print(json.dumps(run_pass(args.pass_n, train=args.train, max_steps=args.max_steps), indent=2))
        return 0
    if args.cmd == "subjects":
        for s in list_subjects():
            if args.family and s["family"] != args.family:
                continue
            print(f"{s['id']:03d}\t{s['family']}\t{s['slug']}\t{s['title']}")
        return 0
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
