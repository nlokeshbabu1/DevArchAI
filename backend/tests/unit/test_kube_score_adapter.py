"""Unit tests for kube-score adapter null filtering and parsing."""

from __future__ import annotations

import json
from pathlib import Path
from unittest.mock import MagicMock, patch

import pytest

from app.scanners.adapters.kube_score_adapter import (
    KubeScoreAdapter,
    _normalize_kube_score_entries,
)


class TestNormalizeKubeScoreEntries:
    def test_null_at_index_zero(self):
        valid, diag = _normalize_kube_score_entries([None])
        assert valid == []
        assert any("index 0" in d for d in diag)

    def test_null_between_valid_objects(self):
        valid, diag = _normalize_kube_score_entries(
            [{"checks": []}, None, {"checks": []}]
        )
        assert len(valid) == 2
        assert any("index 1" in d for d in diag)

    def test_empty_array(self):
        valid, diag = _normalize_kube_score_entries([])
        assert valid == []
        assert diag

    def test_all_null_input(self):
        valid, diag = _normalize_kube_score_entries([None, None])
        assert valid == []
        assert len(diag) == 2

    def test_malformed_json_handled_by_adapter(self, tmp_path: Path):
        k8s_file = tmp_path / "deployment.yaml"
        k8s_file.write_text("apiVersion: apps/v1\nkind: Deployment\n")
        adapter = KubeScoreAdapter()
        with patch.object(adapter, "is_available", return_value=True):
            with patch("subprocess.run") as run:
                run.return_value = MagicMock(stdout="not-json", returncode=0)
                from app.scanners.adapters.base import ScannerOutputError

                with pytest.raises(ScannerOutputError):
                    adapter.scan(
                        tmp_path,
                        {"has_kubernetes": True, "kubernetes_files": ["deployment.yaml"]},
                    )

    def test_valid_mixed_with_invalid_entries(self):
        payload = [
            None,
            {"checks": [{"grade": "F", "check": {"id": "container-security-context"}, "comments": []}]},
            "bad",
        ]
        valid, diag = _normalize_kube_score_entries(payload)
        assert len(valid) == 1
        assert len(diag) == 2

    def test_single_object_root(self):
        valid, _ = _normalize_kube_score_entries({"checks": []})
        assert len(valid) == 1


class TestKubeScoreAdapterScan:
    def test_continues_after_null_only_output(self, tmp_path: Path):
        k8s_file = tmp_path / "deployment.yaml"
        k8s_file.write_text("apiVersion: apps/v1\nkind: Deployment\n")

        adapter = KubeScoreAdapter()
        with patch.object(adapter, "is_available", return_value=True):
            with patch("subprocess.run") as run:
                run.return_value = MagicMock(
                    stdout=json.dumps([None]),
                    returncode=0,
                )
                findings = adapter.scan(
                    tmp_path,
                    {"has_kubernetes": True, "kubernetes_files": ["deployment.yaml"]},
                )
        assert findings == []