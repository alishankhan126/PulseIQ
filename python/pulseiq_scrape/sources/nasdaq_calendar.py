"""Nasdaq calendar API: earnings, IPOs, dividends.

Verified against the live API (2026-10-26):

- ``GET /api/calendar/earnings?date=YYYY-MM-DD``  -> ``data.rows``
- ``GET /api/calendar/dividends?date=YYYY-MM-DD`` -> ``data.calendar.rows``
- ``GET /api/ipo/calendar`` (NO date param — a date param returns 400) ->
  ``data.upcoming.rows`` / ``data.priced.rows``; month/year params are ignored.

Responses are defensive: missing data, unexpected shapes, and non-200 status
codes yield empty lists rather than crashing the job.
"""

from __future__ import annotations

import logging
from typing import Any

from ..http import PoliteHttp

logger = logging.getLogger(__name__)

_BASE = "https://api.nasdaq.com/api/calendar"
_IPO_URL = "https://api.nasdaq.com/api/ipo/calendar"
_CACHE_TTL_SEC = 3600


def _extract_rows(payload: dict[str, Any]) -> list[dict[str, Any]]:
    """Rows may be a direct list or nested one level under a ``{rows: [...]}``
    dict (dividends use ``data.calendar.rows``, ipos use ``data.upcoming.rows``)."""
    data = payload.get("data") or {}
    if isinstance(data, list):
        return [row for row in data if isinstance(row, dict)]
    if not isinstance(data, dict):
        return []
    for key in ("rows", "ipoCalendar", "dividends", "calendar", "upcoming"):
        value = data.get(key)
        if isinstance(value, list):
            return [row for row in value if isinstance(row, dict)]
        if isinstance(value, dict):
            nested = value.get("rows")
            if isinstance(nested, list):
                return [row for row in nested if isinstance(row, dict)]
    return []


def _ok(payload: dict[str, Any]) -> bool:
    status = payload.get("status") or {}
    return status.get("rCode") in (None, 200)


def fetch_earnings(http: PoliteHttp, date: str) -> list[dict[str, Any]]:
    payload = http.get_json(
        f"{_BASE}/earnings",
        params={"date": date},
        cache=True,
        cache_ttl_sec=_CACHE_TTL_SEC,
    )
    if not _ok(payload):
        logger.warning("nasdaq earnings non-200 status for %s: %s", date, payload.get("status"))
        return []
    return _extract_rows(payload)


def fetch_dividends(http: PoliteHttp, date: str) -> list[dict[str, Any]]:
    payload = http.get_json(
        f"{_BASE}/dividends",
        params={"date": date},
        cache=True,
        cache_ttl_sec=_CACHE_TTL_SEC,
    )
    if not _ok(payload):
        logger.warning("nasdaq dividend non-200 status for %s: %s", date, payload.get("status"))
        return []
    return _extract_rows(payload)


def fetch_upcoming_ipos(http: PoliteHttp) -> list[dict[str, Any]]:
    """Single fetch per run — the endpoint has no date-window query."""
    payload = http.get_json(_IPO_URL, cache=True, cache_ttl_sec=_CACHE_TTL_SEC)
    if not _ok(payload):
        logger.warning("nasdaq ipo non-200 status: %s", payload.get("status"))
        return []
    data = payload.get("data") or {}
    if not isinstance(data, dict):
        return []
    upcoming = data.get("upcoming")
    if not isinstance(upcoming, dict):
        return []
    rows = upcoming.get("rows")
    if not isinstance(rows, list):
        return []
    return [row for row in rows if isinstance(row, dict)]
