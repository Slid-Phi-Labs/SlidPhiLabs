"""SLO checker: timed read-only probes vs PROPOSED per-endpoint objectives.

Stdlib only. GET/HEAD only; refuses any other method, non-http(s) URL, or
URL with credentials. Writes only inside this folder: SLO-STANDINGS.md,
slo-standings.jsonl (append-only), evidence/<run>.json.

Exit: 0 gate PASS, 1 gate WARN/FAIL, 2 usage/config error.
Usage: python gid/slo/slo.py [--endpoint ID] [--probes N] [--dry-run]
"""
import argparse
import json
import math
import ssl
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse

HERE = Path(__file__).resolve().parent
CONFIG = HERE / "endpoints.json"
STANDINGS_MD = HERE / "SLO-STANDINGS.md"
STANDINGS_JSONL = HERE / "slo-standings.jsonl"
EVIDENCE = HERE / "evidence"
ALLOWED_METHODS = ("GET", "HEAD")


def now_iso():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def validate_config(cfg):
    errors = []
    eps = cfg.get("endpoints")
    if not isinstance(eps, list) or not eps:
        return ["endpoints must be a non-empty list"]
    seen = set()
    for ep in eps:
        eid = ep.get("id", "?")
        if eid in seen:
            errors.append(f"{eid}: duplicate id")
        seen.add(eid)
        if ep.get("method") not in ALLOWED_METHODS:
            errors.append(f"{eid}: method must be one of {ALLOWED_METHODS}")
        u = urlparse(str(ep.get("url", "")))
        if u.scheme not in ("http", "https") or not u.netloc:
            errors.append(f"{eid}: url must be absolute http(s)")
        if u.username or u.password:
            errors.append(f"{eid}: url must not carry credentials")
        exp = ep.get("expected_status")
        if not isinstance(exp, list) or not exp or not all(
            isinstance(s, int) and 100 <= s <= 599 for s in exp
        ):
            errors.append(f"{eid}: expected_status must be HTTP status ints")
        for key in ("availability_target", "p95_ms_target"):
            if not isinstance(ep.get(key), (int, float)) or ep[key] <= 0:
                errors.append(f"{eid}: {key} must be a positive number")
        if not ep.get("source"):
            errors.append(f"{eid}: source file:line is required")
    return errors


def http_fetch(url, method, timeout_s):
    """One timed probe. Returns (status|None, ms, body|None, error|None)."""
    req = urllib.request.Request(
        url, method=method, headers={"User-Agent": "slidphi-slo/1 (read-only probe)"}
    )
    t0 = time.perf_counter()
    try:
        with urllib.request.urlopen(req, timeout=timeout_s) as resp:
            body = b"" if method == "HEAD" else resp.read(65536)
            return resp.status, (time.perf_counter() - t0) * 1000, body, None
    except urllib.error.HTTPError as e:  # an HTTP answer is a measurement
        try:
            body = e.read(65536)
        except Exception:
            body = b""
        return e.code, (time.perf_counter() - t0) * 1000, body, None
    except Exception as e:  # transport: DNS/connect/TLS/timeout
        return None, (time.perf_counter() - t0) * 1000, None, f"{type(e).__name__}: {e}"


def p95_nearest_rank(values):
    if not values:
        return None
    ordered = sorted(values)
    return ordered[max(0, math.ceil(0.95 * len(ordered)) - 1)]


def probe_endpoint(ep, probes, timeout_s, fetch=http_fetch):
    results = []
    for _ in range(probes):
        status, ms, body, error = fetch(ep["url"], ep["method"], timeout_s)
        good = False
        if status is not None and status in ep["expected_status"]:
            good = True
            needle = ep.get("body_contains")
            if needle:
                text = (body or b"").decode("utf-8", "replace")
                good = needle in text
        results.append(
            {
                "status": status,
                "ms": round(ms, 1),
                "bytes": len(body) if body else 0,
                "ok": good,
                "error": error,
            }
        )
    attempted = len(results)
    ok_count = sum(1 for r in results if r["ok"])
    availability = ok_count / attempted if attempted else 0.0
    p95 = p95_nearest_rank([r["ms"] for r in results if r["ok"]])
    all_transport = all(r["status"] is None for r in results)
    if ok_count == 0 and all_transport:
        verdict = "UNVERIFIED"
    elif availability >= ep["availability_target"] and p95 is not None and p95 <= ep["p95_ms_target"]:
        verdict = "PASS"
    else:
        verdict = "FAIL"
    return {
        "id": ep["id"],
        "surface": ep["surface"],
        "url": ep["url"],
        "expected_status": ep["expected_status"],
        "critical": bool(ep.get("critical")),
        "attempted": attempted,
        "ok": ok_count,
        "availability": round(availability, 4),
        "availability_target": ep["availability_target"],
        "p95_ms": round(p95, 1) if p95 is not None else None,
        "p95_ms_target": ep["p95_ms_target"],
        "status": verdict,
        "evidence_kind": "measured" if not all_transport else "unavailable",
        "probes": results,
    }


def overall_gate(rows):
    if any(r["critical"] and r["status"] in ("FAIL", "UNVERIFIED") for r in rows):
        return "FAIL"
    if any(r["status"] != "PASS" for r in rows):
        return "WARN"
    return "PASS"


def render_md(run):
    lines = [
        f"# SLO standings - {run['run_at']}",
        "",
        "Generated by `slo.py`; never hand-edit. Targets are **PROPOSED** (see SLO.md).",
        f"Gate: **{run['gate']}** - {run['summary']}",
        "",
        "| Endpoint | Surface | Crit | Status | Avail | p95 ms (target) | Probes |",
        "|----------|---------|------|--------|-------|-----------------|--------|",
    ]
    for r in run["endpoints"]:
        p95 = "-" if r["p95_ms"] is None else f"{r['p95_ms']:.0f}"
        probes = "; ".join(
            f"{p['status'] if p['status'] is not None else 'ERR'} {p['ms']:.0f}ms"
            + (f" ({p['error']})" if p["error"] else "")
            for p in r["probes"]
        )
        lines.append(
            f"| {r['id']} | {r['surface']} | {'yes' if r['critical'] else 'no'} | "
            f"{r['status']} | {r['ok']}/{r['attempted']} | {p95} (<={r['p95_ms_target']:.0f}) | {probes} |"
        )
    lines += ["", f"Evidence: `evidence/{run['evidence_file']}`. History: `slo-standings.jsonl`."]
    return "\n".join(lines) + "\n"


def run(cfg, only=None, probes=None, fetch=http_fetch, write=True):
    eps = [e for e in cfg["endpoints"] if only is None or e["id"] == only]
    if not eps:
        raise ValueError(f"unknown endpoint id: {only}")
    n = probes if probes is not None else int(cfg.get("probes_per_endpoint", 3))
    timeout_s = float(cfg.get("timeout_s", 10))
    run_at = now_iso()
    rows = [probe_endpoint(e, n, timeout_s, fetch) for e in eps]
    gate = overall_gate(rows)
    passed = sum(1 for r in rows if r["status"] == "PASS")
    evidence_file = f"run-{run_at.replace(':', '').replace('+0000', 'Z')}.json"
    result = {
        "rubric": "SLO",
        "run_at": run_at,
        "gate": gate,
        "summary": f"{passed}/{len(rows)} endpoints PASS",
        "targets": "PROPOSED",
        "evidence_file": evidence_file,
        "endpoints": rows,
    }
    if write:
        EVIDENCE.mkdir(exist_ok=True)
        (EVIDENCE / evidence_file).write_text(json.dumps(result, indent=1), encoding="utf-8")
        STANDINGS_MD.write_text(render_md(result), encoding="utf-8")
        with STANDINGS_JSONL.open("a", encoding="utf-8") as f:
            f.write(json.dumps(result) + "\n")
    return result


def main(argv=None, fetch=http_fetch):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--endpoint", help="probe only this endpoint id")
    ap.add_argument("--probes", type=int, help="probes per endpoint (1-10)")
    ap.add_argument("--dry-run", action="store_true", help="validate config only")
    ap.add_argument("--config", default=str(CONFIG))
    args = ap.parse_args(argv)
    try:
        cfg = json.loads(Path(args.config).read_text(encoding="utf-8"))
    except Exception as e:
        print(f"config error: {e}", file=sys.stderr)
        return 2
    errors = validate_config(cfg)
    if args.probes is not None and not 1 <= args.probes <= 10:
        errors.append("--probes must be 1..10")
    if errors:
        print("config error:\n- " + "\n- ".join(errors), file=sys.stderr)
        return 2
    if args.dry_run:
        print(f"config OK: {len(cfg['endpoints'])} endpoints, all GET/HEAD public")
        return 0
    try:
        result = run(cfg, only=args.endpoint, probes=args.probes, fetch=fetch)
    except ValueError as e:
        print(f"usage error: {e}", file=sys.stderr)
        return 2
    for r in result["endpoints"]:
        p95 = "-" if r["p95_ms"] is None else f"{r['p95_ms']:.0f}ms"
        print(f"{r['status']:10} {r['id']:26} avail {r['ok']}/{r['attempted']} p95 {p95}")
    print(f"SLO gate: {result['gate']} ({result['summary']}) targets PROPOSED")
    return 0 if result["gate"] == "PASS" else 1


if __name__ == "__main__":
    raise SystemExit(main())
