"""
kube-score adapter — Kubernetes manifest scoring and analysis.
"""

import json
import logging
import shutil
import subprocess
from pathlib import Path
from typing import Any

from app.rule_engine.base import RuleFinding
from app.scanners.adapters.base import BaseScannerAdapter, ScannerOutputError
from app.scanners.normalizer import detect_category, map_severity

logger = logging.getLogger(__name__)


def _normalize_kube_score_entries(data: Any) -> tuple[list[dict[str, Any]], list[str]]:
    """
    Filter invalid kube-score JSON entries (null, non-objects) with diagnostics.

    Returns (valid_entries, diagnostic_messages).
    """
    if data is None:
        return [], ["kube-score JSON root was null"]
    raw_list = data if isinstance(data, list) else [data]
    valid: list[dict[str, Any]] = []
    diagnostics: list[str] = []
    for entry_index, entry in enumerate(raw_list):
        if entry is None:
            diagnostics.append(f"Discarded null kube-score resource at index {entry_index}")
            continue
        if not isinstance(entry, dict):
            diagnostics.append(
                f"Discarded kube-score resource at index {entry_index}: "
                f"expected object, got {type(entry).__name__}"
            )
            continue
        valid.append(entry)
    if not valid and not diagnostics:
        diagnostics.append("kube-score returned no resource objects")
    return valid, diagnostics


class KubeScoreAdapter(BaseScannerAdapter):
    """Adapter for kube-score Kubernetes manifest analysis."""

    @property
    def name(self) -> str:
        return "kube-score"

    @property
    def scanner_id(self) -> str:
        return "kube_score"

    def is_available(self) -> bool:
        return shutil.which("kube-score") is not None

    def scan(self, repo_path: Path, detection: dict[str, Any]) -> list[RuleFinding]:
        findings: list[RuleFinding] = []

        if not detection.get("has_kubernetes", False):
            return findings

        k8s_files = detection.get("kubernetes_files", [])
        if not k8s_files:
            k8s_files = [str(p.relative_to(repo_path)) for p in repo_path.rglob("*")
                         if p.suffix in (".yaml", ".yml")
                         and any(kw in str(p).lower() for kw in ("kubernetes", "k8s", "deployment", "service", "pod", "configmap", "secret", "ingress"))]

        for kf_rel in k8s_files:
            kf_path = repo_path / kf_rel
            if not kf_path.exists():
                continue

            try:
                result = subprocess.run(
                    ["kube-score", "score", str(kf_path), "--output-format", "json"],
                    capture_output=True, text=True, timeout=60,
                )
                output = result.stdout.strip()
                if not output:
                    raise ScannerOutputError(self.scanner_id, "kube-score returned empty JSON output")
                try:
                    data = json.loads(output)
                except json.JSONDecodeError as exc:
                    raise ScannerOutputError(self.scanner_id, f"kube-score returned malformed JSON: {exc}") from exc
                entries, diagnostics = _normalize_kube_score_entries(data)
                for note in diagnostics:
                    logger.info("kube-score parse note: %s (file=%s)", note, kf_rel)

                if not entries:
                    if diagnostics:
                        logger.warning(
                            "kube-score produced no valid resource objects for %s: %s",
                            kf_rel,
                            "; ".join(diagnostics),
                        )
                    continue

                for entry_index, entry in enumerate(entries):
                    checks = entry.get("checks", entry.get("results", []))
                    if checks is None:
                        checks = []
                    if not isinstance(checks, list):
                        raise ScannerOutputError(self.scanner_id, f"kube-score checks at index {entry_index} must be a list")
                    for check_index, check in enumerate(checks):
                        if not isinstance(check, dict):
                            raise ScannerOutputError(
                                self.scanner_id,
                                f"kube-score check at {entry_index}:{check_index} must be an object, got {type(check).__name__}",
                                output_type=type(check).__name__,
                            )
                        check_meta = check.get("check")
                        if check_meta is None:
                            check_meta = {}
                        if not isinstance(check_meta, dict):
                            raise ScannerOutputError(self.scanner_id, f"kube-score check metadata at {entry_index}:{check_index} must be an object")
                        check_id = check_meta.get("id") or check_meta.get("name") or check.get("name") or "KUBE-UNKNOWN"
                        if not isinstance(check_id, str):
                            raise ScannerOutputError(self.scanner_id, f"kube-score check id at {entry_index}:{check_index} must be a string")
                        grade = check.get("grade")
                        if (isinstance(grade, str) and grade.upper() in {"A+", "A", "A-", "B+"}) or (
                            isinstance(grade, (int, float)) and grade >= 8
                        ):
                            continue
                        comments = check.get("comments")
                        if comments is None:
                            comments = []
                        if not isinstance(comments, list):
                            raise ScannerOutputError(self.scanner_id, f"kube-score comments at {entry_index}:{check_index} must be a list or null")
                        comment_parts: list[str] = []
                        for comment_index, comment in enumerate(comments):
                            if not isinstance(comment, dict):
                                raise ScannerOutputError(self.scanner_id, f"kube-score comment at {entry_index}:{check_index}:{comment_index} must be an object")
                            summary = comment.get("summary") or ""
                            detail = comment.get("description") or ""
                            text = ": ".join(part for part in (summary, detail) if part)
                            if text and not isinstance(text, str):
                                raise ScannerOutputError(self.scanner_id, f"kube-score comment text at {entry_index}:{check_index}:{comment_index} must be a string")
                            if text:
                                comment_parts.append(text)
                        comment = "; ".join(comment_parts) or check_meta.get("comment") or check_id
                        if not isinstance(comment, str):
                            raise ScannerOutputError(self.scanner_id, f"kube-score comment at {entry_index}:{check_index} must be a string")
                        severity_str = check.get("severity") or ("low" if isinstance(grade, (int, float)) and grade >= 5 else "high")
                        file_meta = check.get("file")
                        file_ref = file_meta.get("path", str(kf_rel)) if isinstance(file_meta, dict) else str(kf_rel)

                        findings.append(RuleFinding(
                            rule_id=f"kube-score/{check_id}",
                            rule_name=f"kube-score: {check_id}",
                            severity=map_severity(severity_str),
                            category=detect_category(comment, check_id),
                            description=comment,
                            recommendation=f"Review and fix Kubernetes manifest issue: {check_id}",
                            file_path=file_ref or str(kf_rel),
                            scanner_name=self.name,
                            scanner_rule_id=check_id,
                        ))
            except (subprocess.TimeoutExpired, FileNotFoundError):
                raise

        return findings
