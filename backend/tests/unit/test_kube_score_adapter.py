"""Unit tests for kube-score adapter strict parsing."""

from __future__ import annotations

import json
from pathlib import Path
from unittest.mock import MagicMock, patch

import pytest

from app.scanners.adapters.base import ScannerOutputError
from app.scanners.adapters.kube_score_adapter import (
    KubeScoreAdapter,
    _parse_kube_score_entries,
)


class TestParseKubeScoreEntries:
    def test_null_root_raises(self):
        with pytest.raises(ScannerOutputError):
            _parse_kube_score_entries(None, "kube_score")

    @pytest.mark.parametrize("payload", ["unexpected string", 1, 1.5, True])
    def test_scalar_root_raises(self, payload):
        with pytest.raises(ScannerOutputError):
            _parse_kube_score_entries(payload, "kube_score")

    def test_null_entry_raises(self):
        with pytest.raises(ScannerOutputError):
            _parse_kube_score_entries([None], "kube_score")

    def test_non_object_entry_raises(self):
        with pytest.raises(ScannerOutputError):
            _parse_kube_score_entries([{"checks": []}, "bad"], "kube_score")

    def test_empty_array_returns_empty_list(self):
        assert _parse_kube_score_entries([], "kube_score") == []

    def test_single_object_root(self):
        assert _parse_kube_score_entries({"checks": []}, "kube_score") == [{"checks": []}]

    def test_valid_objects_are_returned(self):
        payload = [{"checks": []}, {"checks": []}]
        assert _parse_kube_score_entries(payload, "kube_score") == payload

    def test_malformed_json_handled_by_adapter(self, tmp_path: Path):
        k8s_file = tmp_path / "deployment.yaml"
        k8s_file.write_text("apiVersion: apps/v1\nkind: Deployment\n")
        adapter = KubeScoreAdapter()
        with patch.object(adapter, "is_available", return_value=True):
            with patch("subprocess.run") as run:
                run.return_value = MagicMock(stdout="not-json", returncode=0)
                with pytest.raises(ScannerOutputError):
                    adapter.scan(
                        tmp_path,
                        {"has_kubernetes": True, "kubernetes_files": ["deployment.yaml"]},
                    )


class TestKubeScoreAdapterScan:
    def test_null_only_output_raises(self, tmp_path: Path):
        k8s_file = tmp_path / "deployment.yaml"
        k8s_file.write_text("apiVersion: apps/v1\nkind: Deployment\n")

        adapter = KubeScoreAdapter()
        with patch.object(adapter, "is_available", return_value=True):
            with patch("subprocess.run") as run:
                run.return_value = MagicMock(
                    stdout=json.dumps([None]),
                    returncode=0,
                )
                with pytest.raises(ScannerOutputError):
                    adapter.scan(
                        tmp_path,
                        {"has_kubernetes": True, "kubernetes_files": ["deployment.yaml"]},
                    )
