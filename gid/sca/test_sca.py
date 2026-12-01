"""Fixture tests for sca.py: PASS, FAIL, UNVERIFIED products. Run: python -m pytest gid/sca/test_sca.py"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import sca

FIX = Path(__file__).resolve().parent / "fixtures"
RUN = "2026-11-29T00:00:00+00:00"


def by_id(row):
    return {c["id"]: c for c in row["checks"]}


def test_points_sum_100_and_criticals_exist():
    assert sum(p for _, p, _ in sca.CHECKS) == 100
    assert sca.CRITICAL == {"S-1", "S-2", "S-4"}


def test_pass_npm_fixture():
    row = sca.score_product("pass-npm", FIX / "pass-npm", RUN)
    c = by_id(row)
    assert c["S-1"]["status"] == c["S-2"]["status"] == c["S-3"]["status"] == "PASS"
    assert c["S-4"]["status"] == c["S-5"]["status"] == "PASS"
    assert c["S-6"]["status"] == "UNVERIFIED"  # no offline advisory source, never invented
    assert row["score"] == 85 and row["gate"] == "WARN" and row["vuln_coverage"] == "UNVERIFIED"
    assert row["verified"] == 5 and row["total_checks"] == 6


def test_fail_npm_git_http_and_no_lock():
    row = sca.score_product("fail-npm", FIX / "fail-npm", RUN)
    c = by_id(row)
    assert c["S-4"]["status"] == "FAIL"  # git+http non-registry, critical
    assert c["S-2"]["status"] == "FAIL"  # deps without lockfile, critical
    assert row["gate"] == "FAIL"


def test_cargo_ok_fixture():
    row = sca.score_product("cargo-ok", FIX / "cargo-ok", RUN)
    c = by_id(row)
    assert c["S-1"]["status"] == c["S-2"]["status"] == c["S-3"]["status"] == c["S-4"]["status"] == "PASS"
    assert row["inventory"]["ecosystems"][0]["locked"] == 2


def test_python_unpinned_no_lock_fails_s2():
    row = sca.score_product("py-unpinned", FIX / "py-unpinned", RUN)
    assert by_id(row)["S-2"]["status"] == "FAIL"
    assert row["gate"] == "FAIL"


def test_unverified_missing_product():
    row = sca.score_product("ghost", FIX / "no-such-dir", RUN)
    assert all(c["status"] == "UNVERIFIED" for c in row["checks"])
    assert row["score"] == 0 and row["gate"] == "FAIL" and row["verified"] == 0


def test_redaction_strips_url_userinfo():
    assert "hunter2" not in sca.redact("git+https://user:hunter2@example.invalid/r.git")
    hit_lines = sca.scan_secrets([FIX / "pass-npm" / "package.json"])
    assert hit_lines == []


def test_root_license_not_a_dep_license():
    npm = sca.parse_npm(FIX / "pass-npm")
    assert npm["dep_licenses"] == ["MIT"]  # sole dep; root's own license excluded


def test_registry_scope_50():
    import json
    reg = json.loads(sca.REGISTRY.read_text(encoding="utf-8"))
    assert len(reg["products"]) == 50
