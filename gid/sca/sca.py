#!/usr/bin/env python3
"""SCA checker - software composition analysis, stdlib only, score-only.

Separate gated scoreboard (see SCA.md). Never blended with GID/SUE/LIVE/
PROVE/TASK. No network, no installs, no lockfile writes. Vuln coverage is
UNVERIFIED unless an offline advisory source is present (none detected is
reported, never invented).

CLI: python gid/sca/sca.py [--product NAME] [--score-only]
Exit 0 = ran (gate in output), 2 = usage/config error.
"""
import argparse, json, re, sys, tomllib
from datetime import datetime, timezone
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO_ROOT = HERE.parents[1]  # SlidPhiLabs/
REGISTRY = HERE.parent / "products.registry.json"
MANIFEST_NAMES = ("package.json", "Cargo.toml", "pyproject.toml", "requirements.txt")
SECRET_RE = re.compile(r"(?i)(api[_-]?key|secret|password|passwd|token|auth[_-]?key)\s*[:=]")
USERINFO_RE = re.compile(r"://[^/@\s]+@")
COPYLEFT_RE = re.compile(r"(?i)\b(A?GPL|AGPL)-?[0-9]")

CHECKS = [
    ("S-1", 20, True),   # inventory completeness
    ("S-2", 20, True),   # lockfile presence
    ("S-3", 15, False),  # lock coverage
    ("S-4", 20, True),   # non-registry / non-HTTPS sources
    ("S-5", 10, False),  # license flags
    ("S-6", 15, False),  # known-vuln status (UNVERIFIED offline)
]
MAXP = {c[0]: c[1] for c in CHECKS}
CRITICAL = {c[0] for c in CHECKS if c[2]}


def redact(spec):
    """Strip URL userinfo so no credential can reach any output."""
    return USERINFO_RE.sub("://<redacted>@", str(spec))


def find_manifest_dir(product_dir):
    """Manifests in product dir; else first ancestor (<=4 up) that has any."""
    if not product_dir.is_dir():
        return None, []
    here = [product_dir / n for n in MANIFEST_NAMES if (product_dir / n).is_file()]
    if here:
        return product_dir, here
    for anc in list(product_dir.parents)[:4]:
        found = [anc / n for n in MANIFEST_NAMES if (anc / n).is_file()]
        if found:
            return anc, found
    return product_dir, []


def scan_secrets(manifests):
    """file:line + variable name only; values never recorded."""
    hits = []
    for m in manifests:
        try:
            lines = m.read_text(encoding="utf-8", errors="ignore").splitlines()
        except OSError:
            continue
        for i, line in enumerate(lines, 1):
            for match in SECRET_RE.finditer(line):
                hits.append("%s:%d var=%s" % (m.name, i, match.group(1)))
            if USERINFO_RE.search(line):
                hits.append("%s:%d var=url-userinfo" % (m.name, i))
    return hits


def is_non_registry_npm(spec):
    s = str(spec).strip()
    if s.startswith("workspace:"):
        return "internal"
    if s.startswith(("git+", "git:", "github:", "gitlab:", "bitbucket:",
                     "http://", "https://", "file:", "link:", "portal:",
                     "./", "../", "/")) or "://" in s:
        return "flag"
    return "registry"  # version range, tag, or npm: alias


def parse_npm(mdir):
    out = {"eco": "npm", "direct": {}, "dev": {}, "license": None,
           "lock": None, "locked_names": set(), "locked_count": 0,
           "dep_licenses": [], "error": None}
    pj = mdir / "package.json"
    try:
        data = json.loads(pj.read_text(encoding="utf-8"))
    except Exception as e:
        out["error"] = "package.json unparseable: %s" % type(e).__name__
        return out
    for key in ("dependencies", "peerDependencies", "optionalDependencies"):
        out["direct"].update(data.get(key) or {})
    out["dev"] = data.get("devDependencies") or {}
    lic = data.get("license")
    out["license"] = lic.get("type") if isinstance(lic, dict) else lic
    lock = mdir / "package-lock.json"
    if lock.is_file():
        out["lock"] = lock.name
        try:
            lk = json.loads(lock.read_text(encoding="utf-8"))
            pkgs = lk.get("packages") or {}
            if pkgs:
                out["locked_count"] = max(0, len(pkgs) - 1)
                for path, meta in pkgs.items():
                    if "node_modules/" in path:
                        out["locked_names"].add(path.rsplit("node_modules/", 1)[1])
                    if path and isinstance(meta, dict) and meta.get("license"):
                        out["dep_licenses"].append(str(meta["license"]))  # path "" is the product itself
            else:  # lockfile v1
                deps = lk.get("dependencies") or {}
                out["locked_count"] = len(deps)
                out["locked_names"] = set(deps)
        except Exception as e:
            out["error"] = "package-lock.json unparseable: %s" % type(e).__name__
    return out


def cargo_deps(tbl):
    deps = {}
    for name, spec in (tbl or {}).items():
        if isinstance(spec, dict):
            kind = "flag" if "git" in spec else ("internal" if "path" in spec else "registry")
            ver = spec.get("version", "")
            deps[name] = ("%s %s" % (kind, redact(spec.get("git", spec.get("path", ver))))).strip()
        else:
            deps[name] = "registry %s" % spec
    return deps


def parse_cargo(mdir):
    out = {"eco": "cargo", "direct": {}, "license": None, "lock": None,
           "locked_names": set(), "locked_count": 0, "dep_licenses": [], "error": None}
    try:
        data = tomllib.loads((mdir / "Cargo.toml").read_text(encoding="utf-8"))
    except Exception as e:
        out["error"] = "Cargo.toml unparseable: %s" % type(e).__name__
        return out
    out["direct"].update(cargo_deps(data.get("dependencies")))
    out["direct"].update(cargo_deps(data.get("build-dependencies")))
    ws = (data.get("workspace") or {}).get("dependencies") or {}
    # workspace.dependencies count only when a member references them; record separately
    out["workspace_deps"] = cargo_deps(ws)
    out["license"] = (data.get("package") or {}).get("license")
    lock = mdir / "Cargo.lock"
    if lock.is_file():
        out["lock"] = lock.name
        try:
            lk = tomllib.loads(lock.read_text(encoding="utf-8"))
            pkgs = lk.get("package") or []
            out["locked_count"] = len(pkgs)
            out["locked_names"] = {p.get("name", "") for p in pkgs}
        except Exception as e:
            out["error"] = "Cargo.lock unparseable: %s" % type(e).__name__
    return out


def parse_python(mdir):
    out = {"eco": "python", "direct": {}, "license": None, "lock": None,
           "locked_names": set(), "locked_count": 0, "dep_licenses": [],
           "error": None, "all_pinned": None}
    req = mdir / "requirements.txt"
    if req.is_file():
        pins = []
        for raw in req.read_text(encoding="utf-8", errors="ignore").splitlines():
            line = raw.strip()
            if not line or line.startswith(("#", "-r", "--")):
                continue
            if line.startswith("-e "):
                out["direct"][line[3:].strip()] = "flag editable"
                pins.append(False)
                continue
            name = re.split(r"[<>=!~;\[@ ]", line)[0]
            kind = "flag" if ("://" in line or line.startswith(("git+", "file:"))) else "registry"
            out["direct"][name] = "%s %s" % (kind, redact(line))
            pins.append("==" in line)
        out["all_pinned"] = bool(pins) and all(pins)
    pp = mdir / "pyproject.toml"
    if pp.is_file():
        try:
            data = tomllib.loads(pp.read_text(encoding="utf-8"))
            proj = data.get("project") or {}
            for dep in proj.get("dependencies") or []:
                name = re.split(r"[<>=!~;\[@ ]", dep)[0]
                kind = "flag" if "://" in dep else "registry"
                out["direct"].setdefault(name, "%s %s" % (kind, redact(dep)))
            lic = proj.get("license")
            out["license"] = (lic.get("text") if isinstance(lic, dict) else lic) or out["license"]
            for src in ((data.get("tool") or {}).get("uv", {}).get("sources") or {}).values():
                if isinstance(src, dict) and ("git" in src or "path" in src):
                    out["direct"]["<uv-source>"] = "flag %s" % redact(src.get("git", src.get("path", "")))
        except Exception as e:
            out["error"] = "pyproject.toml unparseable: %s" % type(e).__name__
    for lockname in ("poetry.lock", "uv.lock", "Pipfile.lock"):
        if (mdir / lockname).is_file():
            out["lock"] = lockname
            text = (mdir / lockname).read_text(encoding="utf-8", errors="ignore")
            out["locked_names"] = {n.lower().replace("_", "-") for n in
                                   re.findall(r'(?m)^name\s*=\s*"([^"]+)"', text)}
            out["locked_count"] = len(out["locked_names"])
            break
    if out["lock"] is None and out["all_pinned"]:
        out["lock"] = "requirements.txt (all == pinned)"
        out["locked_names"] = {n.lower().replace("_", "-") for n in out["direct"]}
        out["locked_count"] = len(out["locked_names"])
    return out


def norm(name, eco):
    n = name.lower()
    return n.replace("_", "-") if eco in ("python", "cargo") else n


def has_license_file(mdir):
    return any(p.is_file() for p in mdir.glob("LICEN[SC]E*"))


def score_product(name, product_dir, run_at):
    product_dir = Path(product_dir)
    checks = []

    def add(cid, status, kind, evidence):
        pts = 0
        if status == "PASS":
            pts = MAXP[cid] // 2 if kind == "documented" else MAXP[cid]
        checks.append({"id": cid, "status": status, "points": pts, "max": MAXP[cid],
                       "evidence_kind": kind, "evidence": evidence})

    if not product_dir.is_dir():
        for cid, _, _ in CHECKS:
            add(cid, "UNVERIFIED", "unavailable", "product path missing: %s" % product_dir)
        return finish(name, checks, run_at, {"note": "path missing"})

    mdir, manifests = find_manifest_dir(product_dir)
    shared = "" if mdir == product_dir else " (shared ancestor manifest dir %s)" % mdir
    ecos = []
    names = {m.name for m in manifests}
    if "package.json" in names:
        ecos.append(parse_npm(mdir))
    if "Cargo.toml" in names:
        ecos.append(parse_cargo(mdir))
    if "pyproject.toml" in names or "requirements.txt" in names:
        ecos.append(parse_python(mdir))
    inv = {"manifest_dir": str(mdir), "manifests": sorted(names),
           "ecosystems": [], "secrets": scan_secrets(manifests)}
    total_direct = 0
    for e in ecos:
        total_direct += len(e["direct"])
        inv["ecosystems"].append({"eco": e["eco"], "direct": len(e["direct"]),
                                  "locked": e["locked_count"], "lock": e["lock"],
                                  "deps": {k: redact(v) for k, v in e["direct"].items()}})
    parse_errors = [e["error"] for e in ecos if e["error"]]

    # S-1 inventory
    if parse_errors:
        add("S-1", "UNVERIFIED", "unavailable", "; ".join(parse_errors))
    elif manifests:
        add("S-1", "PASS", "measured",
            "%d manifest(s)%s: %s; direct=%d locked=%d" % (
                len(manifests), shared, ",".join(sorted(names)), total_direct,
                sum(e["locked_count"] for e in ecos)))
    else:
        add("S-1", "PASS", "measured", "searched product dir + 4 ancestors: no manifest, zero-dep inventory")

    # S-2 lockfile presence
    need_lock = [e for e in ecos if e["direct"]]
    if parse_errors:
        add("S-2", "UNVERIFIED", "unavailable", "; ".join(parse_errors))
    elif not need_lock:
        add("S-2", "PASS", "measured", "no direct deps: nothing to lock")
    else:
        missing = [e["eco"] for e in need_lock if not e["lock"]]
        if missing:
            add("S-2", "FAIL", "measured", "missing lockfile for: %s" % ",".join(missing))
        else:
            add("S-2", "PASS", "measured", "lockfile(s): %s" % ",".join(e["lock"] for e in need_lock))

    # S-3 lock coverage (freshness proxy; mtimes unreliable on checkout - SCA.md)
    if parse_errors:
        add("S-3", "UNVERIFIED", "unavailable", "; ".join(parse_errors))
    elif not need_lock:
        add("S-3", "PASS", "measured", "no direct deps to cover")
    elif any(not e["lock"] for e in need_lock):
        add("S-3", "FAIL", "measured", "unlocked ecosystem present (see S-2)")
    else:
        uncovered = []
        for e in need_lock:
            locked = {norm(n, e["eco"]) for n in e["locked_names"]}
            for d in e["direct"]:
                raw = str(e["direct"][d])
                kind = is_non_registry_npm(raw) if e["eco"] == "npm" else raw.split(" ", 1)[0]
                if kind in ("internal", "flag"):
                    continue  # non-registry deps are S-4's charge, not lock coverage
                if norm(d, e["eco"]) not in locked and d not in e["locked_names"]:
                    uncovered.append("%s:%s" % (e["eco"], d))
        if uncovered:
            add("S-3", "FAIL", "measured", "direct deps absent from lock: %s" % ",".join(sorted(uncovered)[:10]))
        elif any(e["locked_count"] == 0 for e in need_lock):
            add("S-3", "UNVERIFIED", "unavailable", "lockfile present but no locked entries parsed")
        else:
            add("S-3", "PASS", "measured", "all registry direct deps present in lock(s)")

    # S-4 non-registry sources
    flagged, internal = [], []
    for e in ecos:
        for dname, spec in e["direct"].items():
            raw = str(spec)
            kind = is_non_registry_npm(raw) if e["eco"] == "npm" else raw.split(" ", 1)[0]
            if kind == "flag":
                flagged.append("%s:%s=%s" % (e["eco"], dname, redact(raw)[:60]))
            elif kind == "internal":
                internal.append("%s:%s" % (e["eco"], dname))
        for dname, spec in (e.get("workspace_deps") or {}).items():
            if str(spec).startswith("flag"):
                flagged.append("cargo-workspace:%s=%s" % (dname, redact(spec)[:60]))
    if parse_errors:
        add("S-4", "UNVERIFIED", "unavailable", "; ".join(parse_errors))
    elif flagged:
        add("S-4", "FAIL", "measured", "non-registry source(s): %s" % "; ".join(flagged[:8]))
    else:
        ev = "all direct deps from registry"
        if internal:
            ev += "; internal workspace/path (allowed, listed): %s" % ",".join(internal[:8])
        add("S-4", "PASS", "measured", ev)

    # S-5 license flags
    prod_lic = next((e["license"] for e in ecos if e.get("license")), None)
    dep_lics = [l for e in ecos for l in e["dep_licenses"]]
    # SPDX "GPL OR <other>" offers a non-copyleft choice: noted, not failed.
    copyleft = [l for l in dep_lics if COPYLEFT_RE.search(l) and " OR " not in l.upper()]
    if copyleft:
        add("S-5", "FAIL", "measured", "copyleft dep license(s) in lock data: %s" % ",".join(sorted(set(copyleft))[:5]))
    elif prod_lic or (mdir and has_license_file(mdir)):
        kind = "measured" if dep_lics or total_direct == 0 else "documented"
        add("S-5", "PASS", kind, "product license=%s; dep license data=%d entries, no copyleft found" % (prod_lic or "LICENSE file", len(dep_lics)))
    elif total_direct == 0 and not manifests:
        add("S-5", "UNVERIFIED", "unavailable", "no manifest/license to evaluate")
    else:
        add("S-5", "UNVERIFIED", "unavailable", "no license field/file in manifest dir; dep licenses unavailable offline")

    # S-6 vulns: no offline advisory source - never invented (SCA.md)
    add("S-6", "UNVERIFIED", "unavailable",
        "no offline advisory source (pip-audit/osv-scanner/trivy/cargo-audit absent; online audit out of probe scope)")

    return finish(name, checks, run_at, inv)


def finish(name, checks, run_at, inv):
    score = sum(c["points"] for c in checks)
    crit_bad = [c for c in checks if c["id"] in CRITICAL and c["status"] in ("FAIL", "UNVERIFIED")]
    crit_fail = [c for c in checks if c["id"] in CRITICAL and c["status"] == "FAIL"]
    if score < 50 or crit_bad:
        gate = "FAIL"
    elif score >= 80 and not any(c["status"] == "UNVERIFIED" for c in checks):
        gate = "PASS"
    else:
        gate = "WARN"
    if crit_fail:
        gate = "FAIL"
    row = {"product": name, "rubric": "SCA", "score": score, "gate": gate,
           "verified": sum(1 for c in checks if c["status"] != "UNVERIFIED"),
           "total_checks": len(checks), "checks": checks, "run_at": run_at,
           "checker": "sca.py", "vuln_coverage": "UNVERIFIED",
           "inventory": inv}
    return row


def render_md(rows, run_at):
    lines = ["# SCA-STANDINGS - separate gated scoreboard (generated by sca.py, never hand-edit)",
             "", "Run: %s - products: %d - vuln coverage: **UNVERIFIED** (no offline advisory source; see SCA.md S-6)" % (run_at, len(rows)),
             "", "Never blended with GID/SUE/LIVE/PROVE/TASK.", "",
             "| Product | SCA score | Gate | Verified | Direct | Locked | Flags |", "|---|---|---|---|---|---|---|"]
    for r in sorted(rows, key=lambda x: (x["score"], x["product"])):
        inv = r.get("inventory") or {}
        ecos = inv.get("ecosystems") or []
        flags = "; ".join(c["id"] + " " + c["status"] for c in r["checks"] if c["status"] != "PASS")
        sec = inv.get("secrets") or []
        if sec:
            flags += " secret-pattern: " + ",".join(sec[:3])
        lines.append("| %s | %d | %s | %d/%d | %d | %d | %s |" % (
            r["product"], r["score"], r["gate"], r["verified"], r["total_checks"],
            sum(e["direct"] for e in ecos), sum(e["locked"] for e in ecos), flags or "-"))
    gates = {}
    for r in rows:
        gates[r["gate"]] = gates.get(r["gate"], 0) + 1
    lines += ["", "Gates: %s - mean score %.1f" % (
        ", ".join("%s=%d" % kv for kv in sorted(gates.items())),
        (sum(r["score"] for r in rows) / len(rows)) if rows else 0.0)]
    return "\n".join(lines) + "\n"


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--product")
    ap.add_argument("--score-only", action="store_true", help="print only; write nothing")
    args = ap.parse_args(argv)
    if not REGISTRY.is_file():
        print("registry missing: %s" % REGISTRY, file=sys.stderr)
        return 2
    products = json.loads(REGISTRY.read_text(encoding="utf-8"))["products"]
    if args.product:
        products = [p for p in products if p["name"] == args.product]
        if not products:
            print("unknown product: %s" % args.product, file=sys.stderr)
            return 2
    run_at = datetime.now(timezone.utc).isoformat(timespec="seconds")
    rows = []
    for p in products:
        row = score_product(p["name"], (REPO_ROOT / p["path"]), run_at)
        rows.append(row)
        print("%s SCA %d %s (verified %d/%d)" % (row["product"], row["score"], row["gate"], row["verified"], row["total_checks"]))
    if not args.score_only:
        with open(HERE / "sca-standings.jsonl", "a", encoding="utf-8") as f:
            for r in rows:
                pub = {k: v for k, v in r.items() if k != "inventory"}
                f.write(json.dumps(pub) + "\n")
        (HERE / "SCA-STANDINGS.md").write_text(render_md(rows, run_at), encoding="utf-8")
        ev = HERE / "evidence" / ("inventory-%s.json" % run_at.replace(":", "").replace("+", "Z"))
        ev.parent.mkdir(exist_ok=True)
        ev.write_text(json.dumps([{"product": r["product"], "inventory": r["inventory"]} for r in rows], indent=1), encoding="utf-8")
        print("wrote SCA-STANDINGS.md, appended %d rows to sca-standings.jsonl, evidence %s" % (len(rows), ev.name))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
