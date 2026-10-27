from __future__ import annotations

from datetime import UTC, datetime

import httpx
import pytest

from pulseiq_scrape import config, outbox
from pulseiq_scrape.http import PoliteHttp
from pulseiq_scrape.jobs.sync_prices import sync_prices
from pulseiq_scrape.store import Store


def _epoch(month: int, day: int, hour: int = 13, minute: int = 30) -> int:
    return int(datetime(2026, month, day, hour, minute, tzinfo=UTC).timestamp())


def _chart_payload(symbol: str, days: list[tuple[int, int, float]]) -> dict:
    """days: (month, day, close)."""
    ts = [_epoch(m, d) for m, d, _ in days]
    closes = [c for _, _, c in days]
    return {
        "chart": {
            "result": [
                {
                    "meta": {"symbol": symbol, "regularMarketTime": _epoch(10, 26, 20) + 1},
                    "timestamp": ts,
                    "indicators": {
                        "quote": [
                            {
                                "open": closes,
                                "high": closes,
                                "low": closes,
                                "close": closes,
                                "volume": [1000.0] * len(closes),
                            }
                        ]
                    },
                }
            ],
            "error": None,
        }
    }


@pytest.fixture()
def small_universe(monkeypatch):
    monkeypatch.setattr(config, "UNIVERSE", ["AAPL", "TSLA"])
    monkeypatch.setattr(config, "INDICES", ["^GSPC"])


def _client(handler) -> PoliteHttp:
    return PoliteHttp(
        min_interval=0,
        max_retries=1,
        transport=httpx.MockTransport(handler),
    )


def test_sync_prices_publishes_bars_for_universe_and_indices(tmp_outbox, small_universe):
    def handler(request: httpx.Request) -> httpx.Response:
        symbol = request.url.path.rstrip("/").split("/")[-1]
        payload = _chart_payload(symbol, [(10, 24, 338.4), (10, 26, 343.9)])
        return httpx.Response(200, json=payload)

    client = _client(handler)
    result = sync_prices(http=client)
    client.close()

    envelope = outbox.read("prices")
    assert envelope is not None
    assert envelope["job"] == "sync_prices"
    assert envelope["schema"] == 1
    assert envelope["count"] == result["rows"] == 6  # 3 symbols x 2 bars

    tickers = {item["ticker"] for item in envelope["items"]}
    assert tickers == {"AAPL", "TSLA", "^GSPC"}

    bar = next(i for i in envelope["items"] if i["ticker"] == "AAPL" and i["date"] == "2026-10-24")
    assert bar["close"] == 338.4
    assert bar["open"] == 338.4
    assert bar["as_of"].startswith("2026-10-26")


def test_sync_prices_unknown_symbol_skipped(tmp_outbox, small_universe):
    def handler(request: httpx.Request) -> httpx.Response:
        symbol = request.url.path.rstrip("/").split("/")[-1]
        if symbol == "TSLA":
            return httpx.Response(404)  # Yahoo: unknown symbol
        return httpx.Response(
            200, json=_chart_payload(symbol, [(10, 24, 100.0)])
        )

    client = _client(handler)
    result = sync_prices(http=client)
    client.close()

    assert result["rows"] == 2  # AAPL + ^GSPC only
    envelope = outbox.read("prices")
    assert envelope is not None
    assert {i["ticker"] for i in envelope["items"]} == {"AAPL", "^GSPC"}


def test_sync_prices_partial_failure_still_publishes(tmp_outbox, small_universe):
    def handler(request: httpx.Request) -> httpx.Response:
        symbol = request.url.path.rstrip("/").split("/")[-1]
        if symbol == "^GSPC":
            return httpx.Response(500)
        return httpx.Response(
            200, json=_chart_payload(symbol, [(10, 24, 50.0), (10, 26, 51.0)])
        )

    client = _client(handler)
    result = sync_prices(http=client)
    client.close()

    assert result["rows"] == 4  # AAPL + TSLA, index failed
    assert "2/3 symbols" in result["message"]


def test_sync_prices_journal_upsert_idempotent(tmp_outbox, small_universe):
    def handler(request: httpx.Request) -> httpx.Response:
        symbol = request.url.path.rstrip("/").split("/")[-1]
        return httpx.Response(200, json=_chart_payload(symbol, [(10, 24, 10.0), (10, 26, 11.0)]))

    client = _client(handler)
    sync_prices(http=client)
    sync_prices(http=client)  # same bars again
    client.close()

    with Store() as store:
        # journal keyed by (ticker, date) -> no duplicate rows after re-runs
        assert store.price_count() == 6
        assert store.price_count("AAPL") == 2
