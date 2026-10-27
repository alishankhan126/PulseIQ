"""Yahoo Finance v8 chart API: daily OHLCV bars for tickers and indices.

Verified live (2026-10-27):

- ``GET query1.finance.yahoo.com/v8/finance/chart/{SYM}?interval=1d&range=1mo``
  works keyless with a browser User-Agent for both tickers (``AAPL``) and
  indices (``%5EGSPC``). Unknown symbols answer HTTP 404, which is an
  expected not-found (mapped to an empty list) rather than an outage.

Why not yfinance: its quote/summary endpoints (v7/v10) 401 without a cookie
crumb, and the crumb machinery is brittle. The v8 chart endpoint is stable
and already proven by the backend's ``providers/yahoo.ts``, so the pipeline
uses it directly via ``PoliteHttp`` (throttle + retry + cache for free).
"""

from __future__ import annotations

import logging
from typing import Any
from urllib.parse import quote as urlquote

from ..http import PoliteHttp

logger = logging.getLogger(__name__)

CHART_URL = "https://query1.finance.yahoo.com/v8/finance/chart"
_ALLOWED_RANGES = ("5d", "1mo", "3mo")
_CACHE_TTL_SEC = 1800  # daily bars are stable intraday; 30 min is plenty


def fetch_chart(http: PoliteHttp, ticker: str, range_key: str = "1mo") -> dict[str, Any]:
    """Fetch a v8 chart payload. Raises ``HttpError`` on failure (404 included)."""
    if range_key not in _ALLOWED_RANGES:
        logger.warning("unsupported range %r for %s, falling back to 1mo", range_key, ticker)
        range_key = "1mo"
    return http.get_json(
        f"{CHART_URL}/{urlquote(ticker, safe='^')}",
        params={"interval": "1d", "range": range_key},
        cache=True,
        cache_ttl_sec=_CACHE_TTL_SEC,
    )
