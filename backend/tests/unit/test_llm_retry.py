"""Tests for LLM retry helper."""

from __future__ import annotations

import pytest

from app.ai.llm_retry import is_permanent_llm_error, is_transient_llm_error


def test_transient_rate_limit_detection():
    assert is_transient_llm_error(RuntimeError("429 Too Many Requests"))


def test_permanent_auth_detection():
    assert is_permanent_llm_error(RuntimeError("401 invalid api key"))


def test_transient_503():
    assert is_transient_llm_error(RuntimeError("503 Service Unavailable"))