"""Canonical, presentation-independent metrics for completed scan results."""

from __future__ import annotations

from collections.abc import Iterable
from typing import Any

SEVERITY_BUCKETS = ("critical", "high", "medium", "low", "info")

# These are the same deductions used by the scoring engine. INFO is intentionally
# zero so informational observations never outrank actionable findings.
SEVERITY_WEIGHTS = {"critical": 20, "high": 10, "medium": 5, "low": 2, "info": 0}


def severity_key(finding: Any) -> str:
    value = getattr(finding, "severity", None)
    value = value.value if hasattr(value, "value") else value
    value = str(value or "info").lower()
    return value if value in SEVERITY_BUCKETS else "info"


def aggregate_severity(findings: Iterable[Any]) -> dict[str, int]:
    counts = {bucket: 0 for bucket in SEVERITY_BUCKETS}
    for finding in findings:
        counts[severity_key(finding)] += 1
    return counts


def aggregate_top_files(findings: Iterable[Any], limit: int = 15) -> list[dict[str, Any]]:
    """Aggregate one row per path and rank by scoring-engine risk deductions."""
    by_path: dict[str, dict[str, Any]] = {}
    for finding in findings:
        path = str(getattr(finding, "file_path", None) or "").strip()
        if not path:
            continue
        row = by_path.setdefault(
            path,
            {
                "file_path": path,
                "findings_count": 0,
                "actionable_count": 0,
                "risk_weight": 0,
                "severities": {bucket: 0 for bucket in SEVERITY_BUCKETS},
                "line_numbers": [],
            },
        )
        severity = severity_key(finding)
        row["findings_count"] += 1
        row["actionable_count"] += int(severity != "info")
        row["risk_weight"] += SEVERITY_WEIGHTS[severity]
        row["severities"][severity] += 1
        line_number = getattr(finding, "line_number", None)
        if line_number is not None and line_number not in row["line_numbers"]:
            row["line_numbers"].append(line_number)

    rows = list(by_path.values())
    rows.sort(
        key=lambda row: (
            row["risk_weight"],
            row["actionable_count"],
            row["findings_count"],
            row["file_path"],
        ),
        reverse=True,
    )
    return rows[:limit]
