"""Shared LLM call retry with exponential backoff, jitter, and rate-limit handling."""

from __future__ import annotations

import asyncio
import random
import re
import time
from typing import Any, Awaitable, Callable, TypeVar

import structlog

from app.ai.context_engine import is_llm_rate_limited, mark_llm_rate_limited

logger = structlog.get_logger(__name__)

T = TypeVar("T")

_MAX_RETRIES = 5
_BASE_DELAY_SECONDS = 1.0
_MAX_DELAY_SECONDS = 60.0


def _parse_retry_after_seconds(error: str) -> float | None:
    match = re.search(r"retry[- ]?after[:\s]+(\d+(?:\.\d+)?)", error, re.IGNORECASE)
    if match:
        return float(match.group(1))
    match = re.search(r"retry in ([\d.]+)s", error, re.IGNORECASE)
    if match:
        return float(match.group(1))
    return None


def is_transient_llm_error(exc: BaseException) -> bool:
    err = str(exc).lower()
    if "429" in err or "503" in err or "resource_exhausted" in err:
        return True
    if "rate" in err and "limit" in err:
        return True
    if "quota" in err or "temporarily unavailable" in err:
        return True
    return False


def is_permanent_llm_error(exc: BaseException) -> bool:
    err = str(exc).lower()
    if any(tok in err for tok in ("401", "403", "invalid api key", "permission denied", "not found")):
        return True
    if "400" in err and "bad request" in err:
        return True
    return False


async def call_with_llm_retry(
    fn: Callable[[], Awaitable[T]],
    *,
    max_retries: int = _MAX_RETRIES,
    operation: str = "llm_call",
) -> T:
    """Invoke an async LLM operation with bounded exponential backoff."""
    last_exc: BaseException | None = None
    for attempt in range(max_retries + 1):
        if is_llm_rate_limited():
            delay = _BASE_DELAY_SECONDS * (2 ** attempt)
            delay = min(_MAX_DELAY_SECONDS, delay + random.uniform(0, 0.5))
            logger.info("LLM_CALL_WAIT_CIRCUIT", operation=operation, delay_seconds=delay)
            await asyncio.sleep(delay)
        try:
            return await fn()
        except Exception as exc:
            last_exc = exc
            if is_permanent_llm_error(exc):
                raise
            if not is_transient_llm_error(exc) or attempt >= max_retries:
                raise
            retry_after = _parse_retry_after_seconds(str(exc))
            if retry_after is not None:
                mark_llm_rate_limited(retry_after)
                delay = min(_MAX_DELAY_SECONDS, retry_after + random.uniform(0, 0.25))
            else:
                mark_llm_rate_limited(60.0)
                delay = min(
                    _MAX_DELAY_SECONDS,
                    _BASE_DELAY_SECONDS * (2 ** attempt) + random.uniform(0, 0.75),
                )
            logger.warning(
                "LLM_CALL_RETRY",
                operation=operation,
                attempt=attempt + 1,
                delay_seconds=round(delay, 2),
                error=str(exc)[:200],
            )
            await asyncio.sleep(delay)
    assert last_exc is not None
    raise last_exc


# Simple per-process throttle (concurrency = 1 per provider family)
_llm_semaphore = asyncio.Semaphore(1)
_last_call_monotonic = 0.0
_MIN_INTERVAL_SECONDS = 0.35


async def throttled_llm_call(fn: Callable[[], Awaitable[T]], *, operation: str = "llm_call") -> T:
    """Serialize LLM calls lightly to reduce burst rate-limit errors."""
    global _last_call_monotonic
    async with _llm_semaphore:
        elapsed = time.monotonic() - _last_call_monotonic
        if elapsed < _MIN_INTERVAL_SECONDS:
            await asyncio.sleep(_MIN_INTERVAL_SECONDS - elapsed + random.uniform(0, 0.05))
        try:
            return await call_with_llm_retry(fn, operation=operation)
        finally:
            _last_call_monotonic = time.monotonic()