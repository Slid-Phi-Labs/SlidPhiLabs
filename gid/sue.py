# -*- coding: utf-8 -*-
"""GID-SUE v2 - score-only lab assessment (Secure / Usable / Efficient / Superior).

Does not modify GID arithmetic. No autofix, no deploy, no spend.

Usage:
  python sue.py [--product NAME] [--registry PATH] [--root PATH]
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
DEFAULT_REGISTRY = HERE / "products.registry.json"
DEFAULT_ROOT = HERE.parent
OUT_MD = HERE / "SUE-STANDINGS.md"
OUT_JSONL = HERE / "sue-standings.jsonl"
GID_JSONL = HERE / "standings.jsonl"
POINTS = 5

CHECKS = [
    ("S-THREAT-01", "Threat notes", "Secure"),
    ("S-AUTH-01", "Auth / gate path", "Secure"),
    ("S-SECRET-01", "Secret handling", "Secure"),
    ("S-SUPPLY-01", "Supply chain", "Secure"),
    ("S-PROVE-01", "Security prove", "Secure"),
    ("U-TASK-01", "Primary task path", "Usable"),
    ("U-EMPTY-01", "Empty / error states", "Usable"),
    ("U-A11Y-01", "Baseline a11y / help", "Usable"),
    ("U-DISC-01", "Discoverability", "Usable"),
    ("U-TIME-01", "Time-to-first-success", "Usable"),
    ("E-BUDGET-01", "Perf budget written", "Efficient"),
    ("E-HOT-01", "Hot path measured", "Efficient"),
    ("E-COST-01", "Cost model", "Efficient"),
    ("E-IDLE-01", "Idle / waste gated", "Efficient"),
    ("E-SIZE-01", "Ship size / deps noted", "Efficient"),
    ("Q-CONTRACT-01", "Correctness contract", "Superior"),
    ("Q-OBS-01", "Observability / receipts", "Superior"),
    ("Q-RECOVER-01", "Recovery documented", "Superior"),
    ("Q-OWN-01", "Ownership named", "Superior"),
    ("Q-LIVE-01", "Live parity evidence", "Superior"),
]

PILLARS = ("Secure", "Usable", "Efficient", "Superior")

SKIP_DIRS = {
    ".git", "node_modules", "target", "__pycache__", ".venv", "venv",
    "dist", "build", "vendor", "third_party", ".tox", ".mypy_cache",
    ".pytest_cache", "site-packages", ".wrangler",
    "voice-agent",  # nested venv + vendored wheels; not product source
}

SECRET_RE = re.compile(
    r"(api[_-]?key|secret|password|token)\s*=\s*['\"]([^'\"]{8,})['\"]",
    re.I,
)
SECRET_OK = re.compile(
    r"your|xxx|example|placeholder|dummy|changeme|\btest\b|\bdemo\b|"
    r"sample|process\.env|os\.environ|getenv|vault|sk_test|pk_test|"
    r"env_secrets|FLY_API|X_ACCESS|RERANK_|encodeURIComponent|Bearer",
    re.I,
)
AUTH_RE = re.compile(
    r"401|403|fail[- ]?closed|unauthorized|ARN_AUTH|X-Agent-Rider|"
    r"warrant|rider_token|requireAuth|checkGate|no[_ ]key|missing.{0,20}"
    r"(key|token|auth|cred)",
    re.I,
)
THREAT_HINT = re.compile(r"threat|mitigat|attack|adversar|abuse|inject|xss|csrf|leak", re.I)
TASK_HINT = re.compile(
    r"(step\s*[123]|##\s*quick\s*start|getting started|primary task|"
    r"in three steps|3 steps|how to)",
    re.I,
)
EMPTY_HINT = re.compile(
    r"empty state|no[_ ]results|error state|fail(?:ed|ure)?|"
    r"assert\.(?:equal|match|rejects)|golden|screenshot",
    re.I,
)
A11Y_HINT = re.compile(
    r"aria-|label=|--help|argparse|click\.Command|docstring|"
    r"@param|keyboard|axe|pa11y|accessible",
    re.I,
)
PERF_HINT = re.compile(
    r"perf(?:ormance)?|latency|p50|p95|budget|ms\b|throughput|benchmark",
    re.I,
)
COST_HINT = re.compile(
    r"\$\d|/mo|/yr|seat|GPU-?h|per (call|GB|token|fetch)|price_|MRR|credits",
    re.I,
)
CONTRACT_HINT = re.compile(
    r"EXACT|REFUSE|invariant|schema|zod|jsonschema|fail closed|assert\.",
    re.I,
)
OBS_HINT = re.compile(
    r"receipt|correlation|request[_-]?id|structured log|console\.(log|info)|"
    r"logger\.|observ",
    re.I,
)
RECOVER_HINT = re.compile(
    r"restart|rollback|drain|peek|recv|409|reuse|recover|rerun|idempoten",
    re.I,
)
OWN_HINT = re.compile(
    r"\b(muse|grok|corey|owner|maintainer|@slidphi)\b",
    re.I,
)
TIMED_HINT = re.compile(r"\b\d+(?:\.\d+)?\s*ms\b|duration_ms|benchmark|timeit|perf_counter", re.I)
IDLE_HINT = re.compile(
    r"CUNI_BIN|STRIPE_|LIVE_|opt[- ]?in|env flag|process\.env|getenv|"
    r"skip.*live|gate assert|without.*key",
    re.I,
)
SIZE_HINT = re.compile(
    r"dependencies|bundle|ship size|dep count|package-lock|Cargo.lock",
    re.I,
)


def load_registry(path: Path) -> list[dict]:
    raw = json.loads(path.read_text(encoding="utf-8"))
    return raw["products"] if isinstance(raw, dict) and "products" in raw else raw


def latest_gid_scores() -> dict[str, int]:
    if not GID_JSONL.is_file():
        return {}
    latest: dict[str, int] = {}
    for line in GID_JSONL.read_text(encoding="utf-8", errors="replace").splitlines():
        line = line.strip()
        if not line:
            continue
        try:
            rec = json.loads(line)
        except json.JSONDecodeError:
            continue
        name = rec.get("name")
        if name and "score" in rec:
            latest[name] = int(rec["score"])
    return latest


def resolve_pdir(root: Path, entry: dict) -> Path:
    rel = entry.get("path") or "."
    p = (root / rel).resolve()
    if not p.exists() and rel.startswith("../"):
        p = (root.parent / rel[3:]).resolve()
    return p


def iter_files(pdir: Path, focus: list[str] | None, limit: int = 400) -> list[Path]:
    out: list[Path] = []
    if not pdir.is_dir():
        return out
    if focus:
        search = [pdir]
        if (pdir / "src").is_dir():
            search.append(pdir / "src")
        for d in search:
            try:
                for f in d.iterdir():
                    if f.is_file() and any(s in f.name for s in focus):
                        out.append(f)
            except OSError:
                pass
        # also sibling tests/docs near focus
        for pat in ("README.md", "CHANGELOG.md", "SECURITY.md", "PERF.md", "DEMO.md"):
            f = pdir / pat
            if f.is_file():
                out.append(f)
        return out[:limit]

    for path in pdir.rglob("*"):
        if len(out) >= limit:
            break
        if not path.is_file():
            continue
        if any(part in SKIP_DIRS for part in path.parts):
            continue
        if path.suffix.lower() in {
            ".png", ".jpg", ".jpeg", ".gif", ".webp", ".ico", ".woff", ".woff2",
            ".pdf", ".zip", ".exe", ".dll", ".so", ".pyc",
        }:
            continue
        out.append(path)
    return out


def read_text(path: Path, max_chars: int = 120_000) -> str:
    try:
        return path.read_text(encoding="utf-8", errors="replace")[:max_chars]
    except OSError:
        return ""


def corpus(pdir: Path, focus: list[str] | None) -> tuple[str, list[Path]]:
    files = iter_files(pdir, focus)
    # Prefer docs
    extra = []
    for name in (
        "SECURITY.md", "PERF.md", "DEMO.md", "README.md", "PLATFORM_PLAN.md",
        "docs/threats.md", "OWNER.md", "OWNERS",
    ):
        f = pdir / name
        if f.is_file() and f not in files:
            extra.append(f)
    # evidence/sue/<product> may live under gid/
    blobs = []
    paths = files + extra
    for f in paths:
        blobs.append(f"\n<<FILE {f.name}>>\n" + read_text(f))
    return "\n".join(blobs), paths


def has_lockfile(pdir: Path) -> bool:
    for name in (
        "package-lock.json", "Cargo.lock", "poetry.lock", "pdm.lock",
        "uv.lock", "requirements.txt", "requirements-lock.txt", "pnpm-lock.yaml",
        "yarn.lock",
    ):
        if (pdir / name).is_file():
            return True
    # walk up one for focus libs under docs/site/api/lib
    parent = pdir.parent
    for name in ("package-lock.json", "Cargo.lock"):
        if (parent / name).is_file() or (parent.parent / name).is_file():
            return True
    return False


def discovery_hit(root: Path, name: str) -> bool:
    needles = {name.lower(), name.lower().replace("-", "")}
    # short aliases
    if name.startswith("psi-"):
        needles.add("psi")
    if name == "agenthq":
        needles.update({"agenthq", "/hq", "agent hq", "hq-month"})
    if name == "conductor":
        needles.add("conductor")
    paths = [
        root / "docs" / "site" / "llms.txt",
        root / "docs" / "site" / ".well-known" / "agent.json",
        root / "docs" / "site" / "products.html",
        root / "docs" / "site" / "pricing.html",
        root / "docs" / "site" / "DISCOVERY.md",
        root / "docs" / "site" / "index.html",
    ]
    for p in paths:
        if not p.is_file():
            continue
        text = read_text(p, 200_000).lower()
        if any(n in text for n in needles if len(n) >= 3):
            return True
    return False


def evidence_dir(root: Path, name: str) -> Path:
    return HERE / "evidence" / "sue" / name


def score_product(root: Path, entry: dict) -> dict:
    name = entry["name"]
    focus = entry.get("focus")
    pdir = resolve_pdir(root, entry)
    text, files = corpus(pdir, focus)
    ev = evidence_dir(root, name)
    ev_secure = read_text(ev / "secure.md") if (ev / "secure.md").is_file() else ""
    ev_live = read_text(ev / "live.md") if (ev / "live.md").is_file() else ""
    ev_threat = read_text(ev / "SECURITY.md") if (ev / "SECURITY.md").is_file() else ""
    ev_perf = read_text(ev / "PERF.md") if (ev / "PERF.md").is_file() else ""
    ev_ttf = read_text(ev / "TTF.md") if (ev / "TTF.md").is_file() else ""
    ev_a11y = read_text(ev / "A11Y.md") if (ev / "A11Y.md").is_file() else ""
    ev_recover = read_text(ev / "RECOVER.md") if (ev / "RECOVER.md").is_file() else ""
    ev_obs = read_text(ev / "OBS.md") if (ev / "OBS.md").is_file() else ""
    ev_hot = read_text(ev / "HOT.md") if (ev / "HOT.md").is_file() else ""
    ev_all = "\n".join([
        ev_secure, ev_live, ev_threat, ev_perf, ev_ttf,
        ev_a11y, ev_recover, ev_obs, ev_hot,
    ])

    scores: dict[str, int] = {}
    evidence: dict[str, str] = {}

    def award(cid: str, ok: bool, note: str) -> None:
        scores[cid] = POINTS if ok else 0
        evidence[cid] = note

    # --- Secure ---
    threat_files = [
        pdir / "SECURITY.md",
        pdir / "docs" / "threats.md",
        root / "docs" / "lab-ledger" / "development" / f"{name}.md",
        ev / "SECURITY.md",
    ]
    threat_text = "\n".join(read_text(f) for f in threat_files if f.is_file())
    threat_ok = (
        len(threat_text) >= 400
        and len(THREAT_HINT.findall(threat_text)) >= 3
        and (name.split("-")[0].lower() in threat_text.lower() or name.lower() in threat_text.lower()
             or (focus and any(s.split(".")[0] in threat_text for s in focus)))
    )
    # also accept SECURITY in corpus with enough threat language
    if not threat_ok and len(threat_text) >= 400 and len(THREAT_HINT.findall(threat_text)) >= 3:
        threat_ok = True
    if not threat_ok and "SECURITY.md" in text and len(THREAT_HINT.findall(text)) >= 5:
        threat_ok = len([m for m in THREAT_HINT.finditer(text)]) >= 5 and len(text) > 800
    award("S-THREAT-01", threat_ok, "threat doc" if threat_ok else "missing SECURITY/threats evidence")

    auth_ok = bool(AUTH_RE.search(text)) or bool(AUTH_RE.search(ev_all))
    award("S-AUTH-01", auth_ok, "auth/fail-closed markers" if auth_ok else "no auth gate evidence")

    secret_bad = False
    for f in files:
        if "test" in f.name.lower():
            continue
        body = read_text(f, 40_000)
        for m in SECRET_RE.finditer(body):
            if not SECRET_OK.search(m.group(0)):
                secret_bad = True
                break
        if secret_bad:
            break
    env_load = bool(re.search(r"process\.env|os\.environ|getenv|Deno\.env", text))
    secret_ok = (not secret_bad) and (env_load or "secret" not in text.lower() or SECRET_OK.search(text) is not None)
    # fail closed if we found bad secrets; otherwise pass if no bad secrets
    secret_ok = not secret_bad
    award("S-SECRET-01", secret_ok, "no high-risk literals" if secret_ok else "plaintext secret literal")

    supply_ok = has_lockfile(pdir) or bool(re.search(r"dependabot|renovate|deps-audit", text, re.I))
    # libs under api/lib often inherit site lockfile
    if not supply_ok and "docs/site" in str(pdir).replace("\\", "/"):
        supply_ok = (root / "docs" / "site" / "package-lock.json").is_file()
    award("S-SUPPLY-01", supply_ok, "lockfile/audit" if supply_ok else "no lockfile or deps audit")

    prove_ok = bool(ev_secure.strip()) or bool(
        re.search(
            r"fail(?:s|ed)? closed|doctor|selftest|create with valid input but no Stripe key|"
            r"PASS \d+ checks|tests \d+|ok - ",
            text,
            re.I,
        )
    )
    # require test file presence for prove signal when no evidence md
    has_test = any("test" in f.name.lower() for f in files) or any(
        (pdir / d).is_dir() for d in ("test", "tests")
    )
    if not ev_secure.strip():
        prove_ok = prove_ok and has_test and bool(
            re.search(r"fail closed|401|403|assert\.|selftest|doctor", text, re.I)
        )
    award("S-PROVE-01", prove_ok, "prove/test evidence" if prove_ok else "no security prove evidence")

    # --- Usable ---
    readme = read_text(pdir / "README.md") if (pdir / "README.md").is_file() else ""
    demo = read_text(pdir / "DEMO.md") if (pdir / "DEMO.md").is_file() else ""
    # AgentHQ UI page
    hq_html = ""
    if name == "agenthq":
        hq_html = read_text(root / "docs" / "site" / "hq.html", 200_000)
    task_blob = readme + "\n" + demo + "\n" + hq_html + "\n" + ev_ttf
    task_ok = bool(TASK_HINT.search(task_blob)) or (
        len(readme) > 500 and bool(re.search(r"^# .+", readme, re.M))
        and bool(re.search(r"```|npm |python |curl |wrangler ", readme))
    ) or bool(TASK_HINT.search(ev_ttf))
    award("U-TASK-01", task_ok, "primary task path" if task_ok else "no clear <=3-step path")

    empty_ok = bool(EMPTY_HINT.search(text + "\n" + hq_html))
    award("U-EMPTY-01", empty_ok, "empty/error evidence" if empty_ok else "no empty/error state evidence")

    a11y_ok = bool(A11Y_HINT.search(text + "\n" + hq_html + "\n" + ev_a11y)) or bool(ev_a11y.strip())
    award("U-A11Y-01", a11y_ok, "a11y/help/types" if a11y_ok else "no a11y/help/docstring evidence")

    disc_ok = discovery_hit(root, name) or bool(re.search(r"see also|llms\.txt|/hq|DISCOVERY", text, re.I))
    award("U-DISC-01", disc_ok, "discovery pointer" if disc_ok else "not linked from catalog/llms")

    ttf_ok = bool(re.search(r"ttf-|time[- ]to[- ]first|15\s*min|cold[- ]start|quickstart", text + task_blob + ev_ttf, re.I))
    # scripted dry-run tests count partial: only full pass if documented OR script named
    if not ttf_ok:
        ttf_ok = any("ttf" in f.name.lower() or "quickstart" in f.name.lower() for f in files)
    if not ttf_ok and (ev / "TTF.md").is_file():
        ttf_ok = True
    award("U-TIME-01", ttf_ok, "TTF documented/scripted" if ttf_ok else "no TTF<=15m evidence")

    # --- Efficient ---
    perf_doc = (read_text(pdir / "PERF.md") if (pdir / "PERF.md").is_file() else "") + "\n" + ev_perf
    budget_ok = bool(PERF_HINT.search(perf_doc)) or bool(
        re.search(r"##\s*perf|latency budget|perf budget", text + ev_perf, re.I)
    )
    award("E-BUDGET-01", budget_ok, "perf budget" if budget_ok else "no PERF budget")

    hot_blob = text + perf_doc + ev_hot
    hot_ok = bool(TIMED_HINT.search(hot_blob)) or bool(re.search(r"benchmark|perf_counter", hot_blob, re.I))
    award("E-HOT-01", hot_ok, "timed/benchmark" if hot_ok else "no hot-path measurement")

    cost_ok = bool(COST_HINT.search(text + task_blob + hq_html))
    # price book mention for sold products
    if not cost_ok and name in {"agenthq", "rider-api", "psi-persist", "chamber", "warrant", "pcc", "quikgater"}:
        cost_ok = discovery_hit(root, name)  # weak - still need cost string
        cost_ok = bool(COST_HINT.search(hq_html + read_text(root / "docs" / "site" / "pricing.html", 100_000)))
    award("E-COST-01", cost_ok, "cost/price stated" if cost_ok else "no cost model")

    idle_ok = bool(IDLE_HINT.search(text)) or (has_test and "stripe" not in text.lower())
    # stricter: default tests must not require live paid - look for skip live or env gate OR no stripe calls in tests
    if "stripe" in text.lower() or "CUNI_BIN" in text:
        idle_ok = bool(re.search(
            r"no Stripe key|without a service URL|CUNI_BIN|opt-?in|LIVE_|gate|fail closed",
            text,
            re.I,
        ))
    else:
        idle_ok = True  # no paid dep mentioned in corpus
    award("E-IDLE-01", idle_ok, "live/paid gated" if idle_ok else "paid/live not gated")

    size_ok = has_lockfile(pdir) or bool(SIZE_HINT.search(text))
    award("E-SIZE-01", size_ok, "deps/lock noted" if size_ok else "no dep/size note")

    # --- Superior ---
    contract_ok = bool(CONTRACT_HINT.search(text))
    award("Q-CONTRACT-01", contract_ok, "contract/invariant" if contract_ok else "no correctness contract")

    obs_ok = bool(OBS_HINT.search(text + "\n" + ev_obs)) or bool(ev_obs.strip())
    award("Q-OBS-01", obs_ok, "receipts/logs" if obs_ok else "no observability evidence")

    recover_ok = bool(RECOVER_HINT.search(text + task_blob + "\n" + ev_recover)) or bool(ev_recover.strip())
    award("Q-RECOVER-01", recover_ok, "recovery path" if recover_ok else "no recovery docs")

    own_blob = text + task_blob + ev_all + read_text(root / "docs" / "lab-ledger" / "development" / f"{name}.md")
    own_ok = bool(OWN_HINT.search(own_blob))
    award("Q-OWN-01", own_ok, "owner named" if own_ok else "no owner seat")

    live_ok = bool(ev_live.strip()) or bool(
        re.search(r"live parity|drift list|production|fly\.|deployed", text + ev_all, re.I)
    )
    # require dated evidence or explicit live.md - soft pass only with evidence file or strong live section
    if not ev_live.strip():
        live_ok = bool(re.search(r"live parity|drift.*\d{4}-\d{2}-\d{2}|production matches", text, re.I))
    award("Q-LIVE-01", live_ok, "live parity evidence" if live_ok else "no live parity evidence")

    pillar = {p: 0 for p in PILLARS}
    for cid, _label, pil in CHECKS:
        pillar[pil] += scores.get(cid, 0)
    total = sum(scores.values())
    open_gaps = [cid for cid, pts in scores.items() if pts == 0]
    return {
        "name": name,
        "path": str(pdir),
        "exists": pdir.is_dir(),
        "score": total,
        "pillars": pillar,
        "scores": scores,
        "evidence": evidence,
        "open_gaps": open_gaps or ["none"],
        "band": (
            "excellence" if total >= 90 else
            "credible" if total >= 70 else
            "not-superior" if total >= 40 else
            "weak"
        ),
    }


def render_md(rows: list[dict], gid_map: dict[str, int], ts: str) -> str:
    rows_sorted = sorted(rows, key=lambda r: (-r["score"], r["name"]))
    scores = [r["score"] for r in rows_sorted]
    n = len(scores)
    mean = sum(scores) / n if n else 0
    med = sorted(scores)[n // 2] if n else 0
    lines = [
        "# GID-SUE Standings (v2 lab assessment)",
        "",
        f"Last run: {ts} UTC. Scores 1-100 per `SUE.md` (Secure / Usable / Efficient / Superior).",
        "GID column is latest hygiene score from `standings.jsonl` (not blended).",
        "",
        f"Lab SUE: **{n} products**, mean **{mean:.1f}**, median **{med}**, "
        f"{sum(1 for s in scores if s >= 90)} excellence (>=90), "
        f"{sum(1 for s in scores if s >= 70)} credible (>=70), "
        f"{sum(1 for s in scores if s < 70)} below superior bar.",
        "",
        "| Rank | Product | SUE | GID | Band | Secure | Usable | Eff | Sup | Open gaps |",
        "|-----:|---------|----:|----:|------|-------:|-------:|----:|----:|-----------|",
    ]
    for i, r in enumerate(rows_sorted, 1):
        p = r["pillars"]
        gaps = ", ".join(r["open_gaps"][:6])
        if len(r["open_gaps"]) > 6:
            gaps += f" +{len(r['open_gaps']) - 6}"
        gid = gid_map.get(r["name"], "-")
        lines.append(
            f"| {i} | {r['name']} | {r['score']} | {gid} | {r['band']} | "
            f"{p['Secure']} | {p['Usable']} | {p['Efficient']} | {p['Superior']} | {gaps} |"
        )
    lines += [
        "",
        "_Generated by `sue.py`. Score-only; does not change GID. Do not hand-edit; re-run SUE._",
        "",
    ]
    return "\n".join(lines)


def main() -> int:
    ap = argparse.ArgumentParser(description="GID-SUE v2 score-only lab assessment")
    ap.add_argument("--product", help="Score one product")
    ap.add_argument("--registry", type=Path, default=DEFAULT_REGISTRY)
    ap.add_argument("--root", type=Path, default=DEFAULT_ROOT)
    args = ap.parse_args()

    products = load_registry(args.registry)
    if args.product:
        products = [p for p in products if p["name"] == args.product]
        if not products:
            print(f"unknown product: {args.product}", file=sys.stderr)
            return 2

    gid_map = latest_gid_scores()
    ts = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%d %H:%M")
    iso = dt.datetime.now(dt.timezone.utc).isoformat()
    rows = []
    for entry in products:
        rec = score_product(args.root, entry)
        rec["ts"] = iso
        rows.append(rec)
        gaps = ",".join(rec["open_gaps"][:8])
        print(f"{rec['name']:<28} SUE {rec['score']:>3}  GID {gid_map.get(rec['name'], '-')!s:>4}  "
              f"S{rec['pillars']['Secure']}/U{rec['pillars']['Usable']}/"
              f"E{rec['pillars']['Efficient']}/Q{rec['pillars']['Superior']}  gaps={gaps}",
              flush=True)

    with OUT_JSONL.open("a", encoding="utf-8") as f:
        for rec in rows:
            f.write(json.dumps({
                "ts": rec["ts"],
                "name": rec["name"],
                "score": rec["score"],
                "pillars": rec["pillars"],
                "open_gaps": rec["open_gaps"],
                "band": rec["band"],
                "gid": gid_map.get(rec["name"]),
                "evidence": rec["evidence"],
            }, ensure_ascii=False) + "\n")

    OUT_MD.write_text(render_md(rows, gid_map, ts), encoding="utf-8")
    print(f"\nWrote {OUT_MD}", flush=True)
    print(f"Appended {len(rows)} rows -> {OUT_JSONL}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
