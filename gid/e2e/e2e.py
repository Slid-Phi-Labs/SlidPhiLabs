#!/usr/bin/env python3
"""e2e.py — E2E journey harness (stdlib only, score-only, separate gate).

Runs the fixed journey list in E2E.md: existing suites as journey gates
via subprocess with timeouts, plus one synthetic offline ArN journey.
Writes only inside gid/e2e/ (standings + evidence). Suites may write
only their normal ignored build/test outputs; sources are never edited.
Exit 0 = ran (gate in output), 2 = usage/config error.
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import subprocess
import sys
import tempfile
import time
from datetime import datetime, timezone
from pathlib import Path

HERE = Path(__file__).resolve().parent
LABS = HERE.parents[1]          # SlidPhiLabs/
HOME = LABS.parent              # C:\Users\ptasz
DEFAULT_TIMEOUT = 600
TAIL_CHARS = 4000

_SECRET_RE = re.compile(
    r"(?i)(sk_(?:live|test)_[A-Za-z0-9]+|api[_-]?key\s*[:=]\s*\S+|"
    r"secret\s*[:=]\s*\S+|password\s*[:=]\s*\S+|bearer\s+[A-Za-z0-9._-]+)")


def redact(text: str) -> str:
    return _SECRET_RE.sub("[REDACTED]", text)


def _npm() -> str:
    return shutil.which("npm") or "npm"


def _node() -> str:
    return shutil.which("node") or "node"


# Fixed journey list. cmd/cwd are resolved at call time so unit tests can
# inject a fake runner without touching the real suites.
def journeys() -> list[dict]:
    py = sys.executable
    arn = HOME / "Agent-Rider-Network"
    return [
        {"id": "E-1", "name": "conductor npm test", "points": 20,
         "critical": True, "kind": "suite",
         "cmd": [_npm(), "test"], "cwd": HOME / "conductor"},
        {"id": "E-2", "name": "ArN protocol pytest", "points": 15,
         "critical": True, "kind": "suite",
         "cmd": [py, "-m", "pytest", "-q", "tests/test_cuni_protocol.py"],
         "cwd": arn},
        {"id": "E-3", "name": "ArN evidence pytest", "points": 15,
         "critical": False, "kind": "suite",
         "cmd": [py, "-m", "pytest", "-q", "evidence/test_evidence_pack.py",
                 "evidence/test_gap_controls.py"], "cwd": arn},
        {"id": "E-4", "name": "HQ node tests", "points": 15,
         "critical": False, "kind": "suite",
         "cmd": [_node(), "--test", "docs/site/api/hq.test.mjs",
                 "docs/site/api/hq-coord.test.mjs"], "cwd": LABS},
        {"id": "E-5", "name": "interlink tests", "points": 15,
         "critical": False, "kind": "suite",
         "cmd": [py, "-m", "pytest", "-q", "test_interlink.py",
                 "test_cards_evidence.py"], "cwd": HOME / "psi" / "interlink"},
        {"id": "E-6", "name": "synthetic offline ArN trail + tamper",
         "points": 20, "critical": True, "kind": "synthetic",
         "cmd": [], "cwd": arn},
    ]


BLOCKED = ["E-B1", "E-B2", "E-B3", "E-B4", "E-B5"]


def default_runner(cmd, cwd, timeout):
    """Run one suite. Returns (exit_code|None, output, duration_ms, error)."""
    start = time.monotonic()
    try:
        proc = subprocess.run(cmd, cwd=str(cwd), timeout=timeout,
                              stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                              text=True, errors="replace")
        ms = int((time.monotonic() - start) * 1000)
        return proc.returncode, proc.stdout or "", ms, None
    except subprocess.TimeoutExpired as e:
        ms = int((time.monotonic() - start) * 1000)
        out = e.output if isinstance(e.output, str) else ""
        return None, out, ms, f"timeout after {timeout}s"
    except (FileNotFoundError, NotADirectoryError, OSError) as e:
        ms = int((time.monotonic() - start) * 1000)
        return None, "", ms, f"{type(e).__name__}: {e}"


def tamper_line(lines: list[str], index: int) -> list[str]:
    """Return a copy with exactly one line altered (one char flipped)."""
    out = list(lines)
    line = out[index]
    # Flip a hex/digit char well inside the JSON so the line stays
    # parseable-shaped but its signatures/hashes no longer verify.
    for i, ch in enumerate(line):
        if ch.isdigit():
            out[index] = line[:i] + ("0" if ch != "0" else "1") + line[i + 1:]
            return out
    out[index] = line[:-2] + "XX" if len(line) > 2 else "XX"
    return out


_SYNTH_FIELDS = [
    ("run.started", {"job": "e2e-synth"}),
    ("hire.posted", {"task_id": "t-e2e", "reward_agc": 1}),
    ("hire.claimed", {"task_id": "t-e2e", "worker_agent_id": "seat-e2e"}),
    ("x402.terms", {"url": "https://example.invalid/x", "price_cents": 1}),
    ("gate.decision", {"caller_agent_id": "seat-e2e", "cost_cents": 1}),
    ("hire.submitted", {"task_id": "t-e2e", "worker_agent_id": "seat-e2e"}),
    ("hire.approved", {"task_id": "t-e2e", "credits_earned": 1}),
    ("run.finished", {"payment_status": "recorded-offline"}),
]


def run_synthetic(arn_root=None, crew_receipts=None):
    """Emit a temp CuNi trail via the real protocol/receipts modules,
    verify it offline, tamper one line, verify the tamper is caught.
    Returns (ok: bool, detail: dict). No network; temp dir only."""
    arn_root = Path(arn_root) if arn_root else HOME / "Agent-Rider-Network"
    crew_receipts = (Path(crew_receipts) if crew_receipts
                     else HOME / "accountable-crew" / "receipts")
    for p in (str(arn_root), str(crew_receipts)):
        if p not in sys.path:
            sys.path.insert(0, p)
    import cuni_protocol as proto  # real ArN protocol module
    import receipts                # real accountable-crew receipts module

    with tempfile.TemporaryDirectory() as tmp:
        keys = Path(tmp) / "keys"
        iss_priv, iss_pub = receipts.ensure_keypair(keys, "issuer")
        seat_priv, _ = receipts.ensure_keypair(keys, "seat")
        trail_path = Path(tmp) / "trail.jsonl"
        trail = receipts.CrewTrail(trail_path, iss_priv, key_id="e2e:synth",
                                   audit_id="e2e/synthetic",
                                   issuer_did="did:agent-rider:e2e-synth")
        for action, fields in _SYNTH_FIELDS:
            proto.emit_to_trail(trail, action, seat_priv, **fields)
        clean = receipts.verify_trail(trail_path, issuer_pubkey=iss_pub)
        clean_ok = [bool(r.get("ok")) for r in clean]

        lines = trail_path.read_text().splitlines()
        tamper_idx = 1 if len(lines) > 1 else 0
        tampered_path = Path(tmp) / "trail-tampered.jsonl"
        tampered_path.write_text("\n".join(tamper_line(lines, tamper_idx)) + "\n")
        tampered = receipts.verify_trail(tampered_path, issuer_pubkey=iss_pub)
        tampered_ok = [bool(r.get("ok")) for r in tampered]
        caught = (len(tampered_ok) == len(lines)
                  and not tampered_ok[tamper_idx])
        detail = {
            "emitted": len(lines), "clean_ok": clean_ok,
            "tampered_line": tamper_idx + 1, "tampered_ok": tampered_ok,
            "tamper_caught": caught,
            "tampered_errors": [r.get("error") or r.get("detail")
                                for r in tampered if not r.get("ok")],
        }
        ok = len(clean_ok) == len(_SYNTH_FIELDS) and all(clean_ok) and caught
        return ok, detail


def score_checks(checks: list[dict]) -> tuple[int, str, int]:
    """Contract S4 gate over journey checks. Returns (score, gate, verified)."""
    score = sum(c["points"] for c in checks)
    verified = sum(1 for c in checks if c["status"] in ("PASS", "FAIL"))
    crit_bad = any(c["critical"] and c["status"] in ("FAIL", "UNVERIFIED")
                   for c in checks)
    any_unverified = any(c["status"] == "UNVERIFIED" for c in checks)
    if crit_bad or score < 50:
        gate = "FAIL"
    elif score >= 80 and not any_unverified:
        gate = "PASS"
    else:
        gate = "WARN"
    return score, gate, verified


def run_journeys(selected=None, timeout=DEFAULT_TIMEOUT, runner=None,
                 synthetic=None, evidence_dir=None) -> dict:
    runner = runner or default_runner
    synthetic = synthetic or run_synthetic
    evidence_dir = Path(evidence_dir) if evidence_dir else HERE / "evidence"
    checks = []
    for j in journeys():
        if selected and j["id"] != selected:
            continue
        start = time.monotonic()
        if j["kind"] == "synthetic":
            try:
                ok, detail = synthetic()
                status = "PASS" if ok else "FAIL"
                kind, ev_name = "measured", f"evidence/{j['id']}.json"
                evidence_dir.mkdir(parents=True, exist_ok=True)
                (evidence_dir / f"{j['id']}.json").write_text(
                    json.dumps(detail, indent=2))
                ms = int((time.monotonic() - start) * 1000)
            except Exception as e:  # tool/module absent -> unavailable
                status, kind = "UNVERIFIED", "unavailable"
                ev_name = f"unavailable: {type(e).__name__}: {e}"
                ms = int((time.monotonic() - start) * 1000)
        else:
            if not Path(j["cwd"]).exists():
                status, kind = "UNVERIFIED", "unavailable"
                ev_name, ms = f"unavailable: cwd missing {j['cwd']}", 0
            else:
                code, out, ms, err = runner(j["cmd"], j["cwd"], timeout)
                evidence_dir.mkdir(parents=True, exist_ok=True)
                tail = redact(out[-TAIL_CHARS:])
                (evidence_dir / f"{j['id']}.txt").write_text(
                    f"cmd: {' '.join(j['cmd'])}\ncwd: {j['cwd']}\n"
                    f"exit: {code}\nduration_ms: {ms}\nerror: {err}\n"
                    f"--- output tail ---\n{tail}")
                ev_name = f"evidence/{j['id']}.txt"
                if err is not None or code is None:
                    status, kind = "UNVERIFIED", "unavailable"
                    ev_name += f" ({err})"
                elif code == 0:
                    status, kind = "PASS", "measured"
                else:
                    status, kind = "FAIL", "measured"
        checks.append({
            "id": j["id"], "name": j["name"], "status": status,
            "points": j["points"] if status == "PASS" else 0,
            "max": j["points"], "critical": j["critical"],
            "evidence_kind": kind, "evidence": ev_name, "duration_ms": ms,
        })
    total_max = sum(c["max"] for c in checks)
    # When a subset runs, score is rescaled to the 0-100 contract scale.
    raw = sum(c["points"] for c in checks)
    score = round(100 * raw / total_max) if total_max else 0
    verified = sum(1 for c in checks if c["status"] in ("PASS", "FAIL"))
    crit_bad = any(c["critical"] and c["status"] in ("FAIL", "UNVERIFIED")
                   for c in checks)
    any_unv = any(c["status"] == "UNVERIFIED" for c in checks)
    gate = ("FAIL" if (crit_bad or score < 50)
            else "PASS" if (score >= 80 and not any_unv) else "WARN")
    return {
        "product": "e2e-lab-journeys", "rubric": "E2E", "score": score,
        "gate": gate, "verified": verified, "total_checks": len(checks),
        "checks": [{k: c[k] for k in
                    ("id", "status", "points", "max", "evidence_kind",
                     "evidence", "duration_ms")} for c in checks],
        "blocked": BLOCKED,
        "run_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "checker": "e2e.py",
    }


def write_standings(row: dict, fence=None) -> None:
    fence = Path(fence) if fence else HERE
    fence.mkdir(parents=True, exist_ok=True)
    with (fence / "e2e-standings.jsonl").open("a") as f:
        f.write(json.dumps(row) + "\n")
    names = {j["id"]: j["name"] for j in journeys()}
    lines = [
        "# E2E standings (generated by e2e.py — never hand-edit)",
        "",
        f"E2E {row['score']} {row['gate']} "
        f"(verified {row['verified']}/{row['total_checks']} journeys) "
        f"· run {row['run_at']}",
        "",
        "| Journey | Status | Points | Duration | Evidence |",
        "|---------|--------|--------|----------|----------|",
    ]
    for c in row["checks"]:
        lines.append(
            f"| {c['id']} {names.get(c['id'], '')} | {c['status']} | "
            f"{c['points']}/{c['max']} | {c['duration_ms']}ms | "
            f"{c['evidence_kind']}: {c['evidence']} |")
    lines += ["", f"BLOCKED-BY-GATE (not run, not scored): "
              f"{', '.join(row['blocked'])} — see E2E.md.", ""]
    (fence / "E2E-STANDINGS.md").write_text("\n".join(lines))


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description="E2E journey harness")
    ap.add_argument("--journey", help="run only this journey id (E-1..E-6)")
    ap.add_argument("--score-only", action="store_true",
                    help="print only the score/gate line")
    ap.add_argument("--timeout", type=int, default=DEFAULT_TIMEOUT)
    ap.add_argument("--no-write", action="store_true",
                    help="do not append standings (evidence still written)")
    args = ap.parse_args(argv)
    valid = {j["id"] for j in journeys()}
    if args.journey and args.journey not in valid:
        print(f"unknown journey {args.journey}; valid: {sorted(valid)}",
              file=sys.stderr)
        return 2
    if args.timeout <= 0:
        print("--timeout must be positive", file=sys.stderr)
        return 2
    row = run_journeys(selected=args.journey, timeout=args.timeout)
    if not args.no_write:
        write_standings(row)
    print(f"E2E {row['score']} {row['gate']} "
          f"(verified {row['verified']}/{row['total_checks']})")
    if not args.score_only:
        for c in row["checks"]:
            print(f"  {c['id']}: {c['status']} {c['points']}/{c['max']} "
                  f"({c['duration_ms']}ms) {c['evidence']}")
        print(f"  BLOCKED-BY-GATE: {', '.join(row['blocked'])}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

