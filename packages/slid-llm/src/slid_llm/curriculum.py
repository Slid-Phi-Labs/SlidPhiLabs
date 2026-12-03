"""×100 subject curriculum for slid-llm betterment.

Pass N ↔ subject N. Each pass corpus = subject slice + shared honesty core.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

PKG = Path(__file__).resolve().parents[2]
DATA = PKG / "data"
CURRICULUM_PATH = DATA / "curriculum.json"
SUBJECTS_DIR = DATA / "subjects"


def load_curriculum(path: Path | None = None) -> dict:
    p = path or CURRICULUM_PATH
    if not p.is_file():
        raise FileNotFoundError(
            f"missing {p}; run: python scripts/build_curriculum_100.py"
        )
    return json.loads(p.read_text(encoding="utf-8"))


def subject_by_pass(pass_n: int, curriculum: dict | None = None) -> dict:
    cur = curriculum or load_curriculum()
    if pass_n < 1 or pass_n > cur["passes"]:
        raise ValueError(f"pass must be 1..{cur['passes']}, got {pass_n}")
    for s in cur["subjects"]:
        if s["id"] == pass_n:
            return s
    raise KeyError(f"no subject id={pass_n}")


def subject_jsonl_path(subject: dict, subjects_dir: Path | None = None) -> Path:
    d = subjects_dir or SUBJECTS_DIR
    return d / f"{subject['id']:03d}-{subject['slug']}.jsonl"


def _read_jsonl(path: Path) -> list[dict]:
    if not path.is_file():
        return []
    rows: list[dict] = []
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line:
            rows.append(json.loads(line))
    return rows


def shared_core_rows(curriculum: dict | None = None) -> list[dict]:
    cur = curriculum or load_curriculum()
    by_slug = {s["slug"]: s for s in cur["subjects"]}
    rows: list[dict] = []
    seen: set[str] = set()
    for slug in cur.get("shared_core_slugs", []):
        s = by_slug[slug]
        path = subject_jsonl_path(s)
        for row in _read_jsonl(path):
            key = json.dumps(row, sort_keys=True)
            if key not in seen:
                seen.add(key)
                rows.append(row)
    return rows


def build_pass_corpus(
    pass_n: int,
    out: Path | None = None,
    *,
    include_shared_core: bool = True,
    curriculum: dict | None = None,
) -> tuple[Path, dict]:
    """Write JSONL for one betterment pass. Returns (path, meta)."""
    cur = curriculum or load_curriculum()
    subject = subject_by_pass(pass_n, cur)
    rows = _read_jsonl(subject_jsonl_path(subject))
    if include_shared_core and subject["slug"] not in cur.get("shared_core_slugs", []):
        # Core first so honesty anchors the batch.
        rows = shared_core_rows(cur) + rows
    out_path = out or (DATA / "passes" / f"pass-{pass_n:03d}-{subject['slug']}.jsonl")
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with out_path.open("w", encoding="utf-8") as fh:
        for row in rows:
            fh.write(json.dumps(row, ensure_ascii=False) + "\n")
    meta = {
        "pass": pass_n,
        "subject_id": subject["id"],
        "slug": subject["slug"],
        "title": subject["title"],
        "family": subject["family"],
        "records": len(rows),
        "corpus": str(out_path),
        "include_shared_core": include_shared_core,
        "train_defaults": cur.get("train_defaults", {}),
    }
    meta_path = out_path.with_suffix(".meta.json")
    meta_path.write_text(json.dumps(meta, indent=2) + "\n", encoding="utf-8")
    return out_path, meta


def list_subjects(curriculum: dict | None = None) -> list[dict]:
    cur = curriculum or load_curriculum()
    return [
        {
            "id": s["id"],
            "slug": s["slug"],
            "title": s["title"],
            "family": s["family"],
            "seeds": len(s.get("seeds", [])),
        }
        for s in cur["subjects"]
    ]


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="slid-llm ×100 curriculum helpers")
    sub = ap.add_subparsers(dest="cmd", required=True)

    p_list = sub.add_parser("list", help="List 100 subjects")
    p_list.add_argument("--family", default=None)

    p_show = sub.add_parser("show", help="Show one pass/subject")
    p_show.add_argument("pass_n", type=int)

    p_build = sub.add_parser("build-pass", help="Write pass corpus JSONL")
    p_build.add_argument("pass_n", type=int)
    p_build.add_argument("--out", type=Path, default=None)
    p_build.add_argument("--no-core", action="store_true")

    p_all = sub.add_parser("build-all-passes", help="Write pass-001..pass-100 corpora")
    p_all.add_argument("--no-core", action="store_true")

    args = ap.parse_args(argv)
    cur = load_curriculum()

    if args.cmd == "list":
        for s in list_subjects(cur):
            if args.family and s["family"] != args.family:
                continue
            print(f"{s['id']:03d}  {s['family']:10}  {s['slug']:28}  {s['title']}  (seeds={s['seeds']})")
        return 0

    if args.cmd == "show":
        s = subject_by_pass(args.pass_n, cur)
        print(json.dumps({k: v for k, v in s.items() if k != "seeds"}, indent=2))
        print("--- seeds ---")
        for seed in s.get("seeds", []):
            print("Q:", seed["user"])
            print("A:", seed["assistant"][:160], "...")
            print()
        return 0

    if args.cmd == "build-pass":
        path, meta = build_pass_corpus(
            args.pass_n, args.out, include_shared_core=not args.no_core, curriculum=cur
        )
        print(json.dumps(meta, indent=2))
        print(f"wrote {meta['records']} rows -> {path}")
        return 0

    if args.cmd == "build-all-passes":
        total = 0
        for n in range(1, cur["passes"] + 1):
            _, meta = build_pass_corpus(
                n, include_shared_core=not args.no_core, curriculum=cur
            )
            total += meta["records"]
            print(f"pass {n:03d} {meta['slug']}: {meta['records']} rows")
        print(f"total rows across passes: {total}")
        return 0

    return 1


if __name__ == "__main__":
    raise SystemExit(main())
