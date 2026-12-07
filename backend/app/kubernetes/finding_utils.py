"""Security finding fingerprints and deduplication for Kubernetes scans."""

from __future__ import annotations

import hashlib
import json
from typing import Any


def security_finding_fingerprint(finding: dict[str, Any]) -> str:
    """Stable id for the same logical finding on the same resource."""
    payload = {
        "rule_id": finding.get("rule_id"),
        "namespace": finding.get("namespace") or "",
        "resource": finding.get("resource"),
        "container": finding.get("container") or "",
        "evidence": finding.get("evidence") or {},
    }
    raw = json.dumps(payload, sort_keys=True, default=str)
    return hashlib.sha256(raw.encode()).hexdigest()[:32]


def deduplicate_security_findings(findings: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Merge duplicate scanner rows; keep the first occurrence."""
    out: list[dict[str, Any]] = []
    seen: set[str] = set()
    for finding in findings:
        fp = security_finding_fingerprint(finding)
        if fp in seen:
            continue
        seen.add(fp)
        enriched = {**finding, "fingerprint": fp}
        out.append(enriched)
    return out


def unique_severity_counts(findings: list[dict[str, Any]]) -> dict[str, int]:
    """Count unique findings by normalized severity bucket."""
    deduped = deduplicate_security_findings(findings)
    counts = {"critical": 0, "high": 0, "medium": 0, "low": 0, "informational": 0}
    for f in deduped:
        sev = str(f.get("severity", "medium")).lower()
        if sev not in counts:
            sev = "medium"
        counts[sev] += 1
    return counts