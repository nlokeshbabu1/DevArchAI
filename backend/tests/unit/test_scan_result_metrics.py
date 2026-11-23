from types import SimpleNamespace

from app.services.scan_result_metrics import aggregate_severity, aggregate_top_files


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
