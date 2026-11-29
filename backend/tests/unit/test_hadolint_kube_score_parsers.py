"""Regression coverage for defensive external scanner output parsing."""

import json
from pathlib import Path
from unittest.mock import patch

import pytest

from app.scanners.adapters.base import ScannerOutputError
from app.scanners.adapters.hadolint_adapter import HadolintAdapter
from app.scanners.adapters.kube_score_adapter import KubeScoreAdapter


class Completed:
    def __init__(self, stdout: str, returncode: int = 0, stderr: str = ""):
        self.stdout = stdout
        self.returncode = returncode
        self.stderr = stderr


def test_hadolint_normal_empty_and_multiple_findings(tmp_path: Path):
    dockerfile = tmp_path / "Dockerfile"
    dockerfile.write_text("FROM alpine\nRUN echo hi\n")
    output = json.dumps([
        {"code": "DL3006", "level": "warning", "message": "Always tag the version of an image explicitly", "line": 1},
        {"code": "DL3008", "level": "error", "message": "Pin versions in apk add", "line": 2},
    ])
    with patch("app.scanners.adapters.hadolint_adapter.subprocess.run", return_value=Completed(output)):
        findings = HadolintAdapter().scan(tmp_path, {"docker_files": ["Dockerfile"]})
    assert len(findings) == 2
    assert findings[0].scanner_rule_id == "DL3006"
    assert findings[1].line_number == 2


@pytest.mark.parametrize("payload", ["not-json", "\"unexpected string\"", "[null]", "[1]"])
def test_hadolint_rejects_invalid_structures(tmp_path: Path, payload: str):
    (tmp_path / "Dockerfile").write_text("FROM alpine\n")
    with patch("app.scanners.adapters.hadolint_adapter.subprocess.run", return_value=Completed(payload)):
        with pytest.raises(ScannerOutputError):
            HadolintAdapter().scan(tmp_path, {"docker_files": ["Dockerfile"]})


def test_hadolint_empty_output_is_invalid_not_zero_findings(tmp_path: Path):
    (tmp_path / "Dockerfile").write_text("FROM alpine\n")
    with patch("app.scanners.adapters.hadolint_adapter.subprocess.run", return_value=Completed("")):
        with pytest.raises(ScannerOutputError, match="empty"):
            HadolintAdapter().scan(tmp_path, {"docker_files": ["Dockerfile"]})


def _kube_output() -> str:
    return json.dumps([{
        "object_meta": {"name": "demo"},
        "checks": [
            {"check": {"id": "container-resources", "name": "Container Resources"}, "grade": 1,
             "comments": [{"summary": "CPU limit is not set", "description": "Set resources.limits.cpu"}]},
            {"check": {"id": "stable-version"}, "grade": 10, "comments": None},
        ],
    }])


def test_kube_score_normal_output_preserves_findings_and_skips_good_grade(tmp_path: Path):
    manifest = tmp_path / "deployment.yaml"
    manifest.write_text("kind: Deployment\n")
    with patch("app.scanners.adapters.kube_score_adapter.subprocess.run", return_value=Completed(_kube_output())):
        findings = KubeScoreAdapter().scan(tmp_path, {"has_kubernetes": True, "kubernetes_files": ["deployment.yaml"]})
    assert len(findings) == 1
    assert findings[0].scanner_rule_id == "container-resources"
    assert "CPU limit" in findings[0].description
    assert findings[0].file_path == "deployment.yaml"


@pytest.mark.parametrize("payload", ["not-json", "\"unexpected string\"", "[null]", '[{"checks":"unexpected"}]', '[{"checks":["unexpected"]}]'])
def test_kube_score_rejects_invalid_nested_structures(tmp_path: Path, payload: str):
    (tmp_path / "deployment.yaml").write_text("kind: Deployment\n")
    with patch("app.scanners.adapters.kube_score_adapter.subprocess.run", return_value=Completed(payload)):
        with pytest.raises(ScannerOutputError):
            KubeScoreAdapter().scan(tmp_path, {"has_kubernetes": True, "kubernetes_files": ["deployment.yaml"]})


def test_kube_score_null_and_empty_output_are_diagnostic_errors(tmp_path: Path):
    (tmp_path / "deployment.yaml").write_text("kind: Deployment\n")
    for payload in ("", "null"):
        with patch("app.scanners.adapters.kube_score_adapter.subprocess.run", return_value=Completed(payload)):
            with pytest.raises(ScannerOutputError):
                KubeScoreAdapter().scan(tmp_path, {"has_kubernetes": True, "kubernetes_files": ["deployment.yaml"]})
