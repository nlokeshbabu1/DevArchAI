from types import SimpleNamespace

from app.services.scan_result_metrics import aggregate_severity, aggregate_top_files, canonical_finding_identity


def finding(path, severity, line):
    return SimpleNamespace(file_path=path, severity=severity, line_number=line)


def test_canonical_counts_reconcile_with_all_five_severities():
    findings = [
        finding(".github/workflows/backend.yml", "info", 2),
        finding(".github/workflows/backend.yml", "high", 8),
        finding("Dockerfile", "medium", 4),
    ]
    counts = aggregate_severity(findings)
    assert sum(counts.values()) == len(findings)
    assert counts == {"critical": 0, "high": 1, "medium": 1, "low": 0, "info": 1}


def test_top_files_aggregates_paths_and_ranks_actionable_risk_over_info_volume():
    findings = [
        *[finding("docs/checks.yml", "info", index) for index in range(10)],
        finding("infra/main.tf", "critical", 12),
        finding("infra/main.tf", "low", 20),
    ]
    rows = aggregate_top_files(findings)
    assert [row["file_path"] for row in rows] == ["infra/main.tf", "docs/checks.yml"]
    assert rows[0]["findings_count"] == 2
    assert rows[0]["actionable_count"] == 2
    assert rows[0]["risk_weight"] == 22
    assert rows[0]["line_numbers"] == [12, 20]


def test_canonical_finding_identity_merges_cross_scanner_observations():
    first = type("Finding", (), {
        "rule_id": "CKV_K8S_1", "file_path": "./k8s/app.yaml", "line_number": 12,
        "resource_name": "Deployment/app", "package": None, "cve": None,
    })()
    second = type("Finding", (), {
        "rule_id": "ckv_k8s_1", "file_path": "k8s\\app.yaml", "line_number": 12,
        "resource_name": "deployment/app", "package": None, "cve": None,
    })()
    assert canonical_finding_identity(first) == canonical_finding_identity(second)


def test_canonical_finding_identity_keeps_distinct_resources_separate():
    attrs = {"rule_id": "K8S-SEC-001", "file_path": "k8s/app.yaml", "line_number": 12, "package": None, "cve": None}
    first = type("Finding", (), {**attrs, "resource_name": "Deployment/app"})()
    second = type("Finding", (), {**attrs, "resource_name": "Deployment/worker"})()
    assert canonical_finding_identity(first) != canonical_finding_identity(second)
