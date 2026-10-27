from __future__ import annotations

from datetime import UTC, datetime

import httpx

from pulseiq_scrape.http import PoliteHttp
from pulseiq_scrape.sources import yahoo_prices
from pulseiq_scrape.transform import yahoo_chart_to_bars


def _payload(*bars: tuple[int, float | None, float | None, float | None, float | None, float | None]):
    """Build a v8 chart payload. bars: (epoch, open, high, low, close, volume)."""
    ts = [b[0] for b in bars]
    quote = {
        "open": [b[1] for b in bars],
        "high": [b[2] for b in bars],
        "low": [b[3] for b in bars],
        "close": [b[4] for b in bars],
        "volume": [b[5] for b in bars],
    }
    return {
        "chart": {
            "result": [
                {
                    "meta": {"symbol": "AAPL", "regularMarketTime": META_TIME},
                    "timestamp": ts,
                    "indicators": {"quote": [quote]},
                }
            ],
            "error": None,
        }
    }


# Deterministic session timestamps (UTC): two trading days + meta market time.
def _epoch(month: int, day: int, hour: int = 13, minute: int = 30) -> int:
    return int(datetime(2026, month, day, hour, minute, tzinfo=UTC).timestamp())


DAY_1 = _epoch(10, 24)  # 2026-10-24 13:30 UTC
DAY_2 = _epoch(10, 25)  # 2026-10-25 13:30 UTC
META_TIME = _epoch(10, 26, 20) + 1  # regularMarketTime


def test_chart_to_bars_maps_fields():
    bars = yahoo_chart_to_bars(
        "aapl",
        _payload(
            (DAY_1, 330.0, 340.0, 329.0, 338.4, 1_000_000),
            (DAY_2, 338.4, 345.0, 337.0, 343.9, 2_000_000),
        ),
    )
    assert len(bars) == 2
    first, second = bars
    assert first.ticker == "AAPL"  # uppercased
    assert first.date == "2026-10-24"
    assert first.open == 330.0
    assert first.high == 340.0
    assert first.low == 329.0
    assert first.close == 338.4
    assert first.volume == 1_000_000
    assert first.as_of == datetime.fromtimestamp(META_TIME, UTC).isoformat()
    assert second.date == "2026-10-25"
    assert second.close == 343.9


def test_chart_to_bars_skips_null_closes():
    bars = yahoo_chart_to_bars(
        "AAPL",
        _payload(
            (DAY_1, 330.0, 340.0, 329.0, 338.4, 1.0),
            (DAY_2, None, None, None, None, None),  # holiday / missing session
        ),
    )
    assert len(bars) == 1
    assert bars[0].date == "2026-10-24"


def test_chart_to_bars_null_ohlc_falls_back_to_close():
    bars = yahoo_chart_to_bars(
        "AAPL",
        _payload((DAY_1, None, None, None, 338.4, None)),
    )
    assert len(bars) == 1
    bar = bars[0]
    assert bar.open == bar.high == bar.low == bar.close == 338.4
    assert bar.volume == 0.0


def test_chart_to_bars_empty_payload():
    assert yahoo_chart_to_bars("AAPL", {}) == []
    assert yahoo_chart_to_bars("AAPL", {"chart": {"result": []}}) == []
    assert yahoo_chart_to_bars("AAPL", {"chart": {"result": [{}], "error": None}}) == []


def test_fetch_chart_sends_range_and_interval():
    seen: dict[str, str] = {}

    def handler(request: httpx.Request) -> httpx.Response:
        seen["path"] = request.url.path
        seen["interval"] = request.url.params.get("interval", "")
        seen["range"] = request.url.params.get("range", "")
        return httpx.Response(200, json=_payload((DAY_1, 1.0, 2.0, 0.5, 1.5, 10.0)))

    client = PoliteHttp(min_interval=0, max_retries=1, transport=httpx.MockTransport(handler))
    payload = yahoo_prices.fetch_chart(client, "AAPL", "1mo")
    client.close()

    assert seen["path"].endswith("/AAPL")
    assert seen["interval"] == "1d"
    assert seen["range"] == "1mo"
    assert payload["chart"]["result"]


def test_fetch_chart_index_symbol_is_not_over_encoded():
    seen: dict[str, str] = {}

    def handler(request: httpx.Request) -> httpx.Response:
        seen["path"] = request.url.path
        return httpx.Response(200, json=_payload((DAY_1, 1.0, 2.0, 0.5, 1.5, 10.0)))

    client = PoliteHttp(min_interval=0, max_retries=1, transport=httpx.MockTransport(handler))
    yahoo_prices.fetch_chart(client, "^GSPC", "5d")
    client.close()

    assert seen["path"].endswith("/^GSPC")  # caret kept readable, not %255E


def test_fetch_chart_bad_range_falls_back_to_1mo():
    seen: dict[str, str] = {}

    def handler(request: httpx.Request) -> httpx.Response:
        seen["range"] = request.url.params.get("range", "")
        return httpx.Response(200, json=_payload((DAY_1, 1.0, 2.0, 0.5, 1.5, 10.0)))

    client = PoliteHttp(min_interval=0, max_retries=1, transport=httpx.MockTransport(handler))
    yahoo_prices.fetch_chart(client, "AAPL", "10y")
    client.close()

    assert seen["range"] == "1mo"
