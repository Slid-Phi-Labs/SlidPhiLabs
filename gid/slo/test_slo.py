"""Offline tests for slo.py: injected fetcher only, no network."""
import copy
import json
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent))
import slo  # noqa: E402

EP = {
    "id": "t-ok",
    "surface": "site",
    "method": "GET",
    "url": "https://example.invalid/x",
    "expected_status": [200],
    "critical": True,
    "availability_target": 1.0,
    "p95_ms_target": 500,
    "source": "test:1",
}


def fetch_from(seq):
    it = iter(seq)

    def fetch(url, method, timeout_s):
        return next(it)

    return fetch


def test_pass_when_status_and_p95_within_targets():
    r = slo.probe_endpoint(EP, 3, 1, fetch_from([(200, 100, b"a", None)] * 3))
    assert r["status"] == "PASS" and r["availability"] == 1.0 and r["p95_ms"] == 100


def test_fail_on_wrong_status_is_measured():
    r = slo.probe_endpoint(EP, 3, 1, fetch_from([(500, 100, b"", None)] * 3))
    assert r["status"] == "FAIL" and r["evidence_kind"] == "measured"


def test_unverified_when_all_transport_errors():
    r = slo.probe_endpoint(EP, 2, 1, fetch_from([(None, 900, None, "URLError: x")] * 2))
    assert r["status"] == "UNVERIFIED" and r["evidence_kind"] == "unavailable"


def test_fail_on_p95_miss_and_on_missing_body_needle():
    slow = slo.probe_endpoint(EP, 1, 1, fetch_from([(200, 999, b"a", None)]))
    assert slow["status"] == "FAIL"
    ep = {**EP, "body_contains": "sample_402"}
    body = slo.probe_endpoint(ep, 1, 1, fetch_from([(200, 10, b"{}", None)]))
    assert body["status"] == "FAIL"
    ok = slo.probe_endpoint(
        ep, 1, 1, fetch_from([(200, 10, b'{"sample_402":{}}', None)])
    )
    assert ok["status"] == "PASS"


def test_expected_404_and_402_are_success_statuses():
    ep404 = {**EP, "expected_status": [404], "body_contains": "unknown_hq"}
    r = slo.probe_endpoint(
        ep404, 1, 1, fetch_from([(404, 10, b'{"reason":"unknown_hq"}', None)])
    )
    assert r["status"] == "PASS"
    ep402 = {**EP, "expected_status": [402]}
    assert slo.probe_endpoint(ep402, 1, 1, fetch_from([(402, 10, b"{}", None)]))["status"] == "PASS"


def test_p95_nearest_rank():
    assert slo.p95_nearest_rank([]) is None
    assert slo.p95_nearest_rank([10]) == 10
    assert slo.p95_nearest_rank(list(range(1, 21))) == 19  # ceil(.95*20)=19th


def test_gate_critical_vs_noncritical():
    def row(crit, status):
        return {"critical": crit, "status": status}

    assert slo.overall_gate([row(True, "PASS"), row(False, "PASS")]) == "PASS"
    assert slo.overall_gate([row(True, "PASS"), row(False, "FAIL")]) == "WARN"
    assert slo.overall_gate([row(True, "UNVERIFIED"), row(False, "PASS")]) == "FAIL"


def test_config_refuses_post_and_credentials_and_shipped_config_ok():
    cfg = {"endpoints": [{**EP, "method": "POST"}]}
    assert slo.validate_config(cfg)
    cfg = {"endpoints": [{**EP, "url": "https://u:p@example.invalid/"}]}
    assert slo.validate_config(cfg)
    shipped = json.loads((Path(__file__).parent / "endpoints.json").read_text("utf-8"))
    assert slo.validate_config(shipped) == []
    assert all(e["method"] in ("GET", "HEAD") for e in shipped["endpoints"])


def test_run_and_exit_codes_with_stub_fetcher(tmp_path, monkeypatch):
    monkeypatch.setattr(slo, "EVIDENCE", tmp_path / "evidence")
    monkeypatch.setattr(slo, "STANDINGS_MD", tmp_path / "SLO-STANDINGS.md")
    monkeypatch.setattr(slo, "STANDINGS_JSONL", tmp_path / "slo-standings.jsonl")
    cfg = {"probes_per_endpoint": 2, "timeout_s": 1, "endpoints": [copy.deepcopy(EP)]}
    result = slo.run(cfg, fetch=fetch_from([(200, 50, b"a", None)] * 2))
    assert result["gate"] == "PASS"
    assert (tmp_path / "SLO-STANDINGS.md").exists()
    rows = (tmp_path / "slo-standings.jsonl").read_text("utf-8").strip().splitlines()
    assert len(rows) == 1 and json.loads(rows[0])["gate"] == "PASS"
    assert slo.main(["--dry-run"]) == 0
    assert slo.main(["--config", str(tmp_path / "missing.json")]) == 2
    bad = slo.main([], fetch=fetch_from([(500, 1, b"", None)] * 40))
    assert bad == 1  # real config endpoints all fail -> gate exit 1, writes to tmp
