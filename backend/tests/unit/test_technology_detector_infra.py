"""Infrastructure detection helpers."""

from pathlib import Path

from app.scanners.technology_detector import has_supported_infrastructure_files


def test_python_only_repo_has_no_supported_infrastructure(tmp_path: Path):
    (tmp_path / "main.py").write_text("print('hello')\n")
    assert has_supported_infrastructure_files(tmp_path) is False


def test_dockerfile_repo_is_supported(tmp_path: Path):
    (tmp_path / "Dockerfile").write_text("FROM python:3.12\n")
    assert has_supported_infrastructure_files(tmp_path) is True