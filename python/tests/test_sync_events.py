from __future__ import annotations

import httpx
import pytest

from pulseiq_scrape import config, outbox
from pulseiq_scrape.http import PoliteHttp
from pulseiq_scrape.jobs.sync_events import sync_events


def _client(handler, **kwargs) -> PoliteHttp:
    return PoliteHttp(
        min_interval=0,
        max_retries=kwargs.pop("max_retries", 1),
        transport=httpx.MockTransport(handler),
    )


def _earnings_payload(symbol: str, name: str) -> dict:
    return {
        "data": {
            "rows": [
                {
                    "symbol": symbol,
                    "name": name,
                    "epsForecast": "$2.50",
                    "time": "time-post-market",
                    "noOfEsts": "30",
                    "fiscalQuarterEnding": "Sep/2026",
                }
            ]
        },
        "status": {"rCode": 200},
    }


def _dividend_payload(symbol: str) -> dict:
    return {
        "data": {
            "calendar": {
                "rows": [
                    {
                        "symbol": symbol,
                        "companyName": f"{symbol} Inc.",
                        "dividend_Rate": 0.50,
                        "dividend_Ex_Date": "11/14/2026",
                    }
                ]
            }
        },
        "status": {"rCode": 200},
    }


def _ipo_payload(symbol: str) -> dict:
    return {
        "data": {
            "priced": {"rows": []},
            "upcoming": {
                "rows": [
                    {
                        "proposedTickerSymbol": symbol,
                        "companyName": f"{symbol} Holdings",
                        "proposedExchange": "NASDAQ",
                        "proposedSharePrice": "15.00",
                        "sharesOffered": "5,000,000",
                        "expectedPricingDate": "11/20/2026",
                    }
                ]
            },
        },
        "status": {"rCode": 200},
    }


def _empty_payload() -> dict:
    return {"data": None, "status": {"rCode": 200}}


@pytest.fixture()
def short_lookahead(monkeypatch):
    monkeypatch.setattr(config, "EVENTS_LOOKAHEAD_BUSINESS_DAYS", 2)


def test_sync_events_publishes_envelope(tmp_outbox, short_lookahead):
    def handler(request: httpx.Request) -> httpx.Response:
        url = str(request.url)
        if "/calendar/earnings" in url:
            return httpx.Response(200, json=_earnings_payload("AAPL", "Apple Inc."))
        if "/calendar/dividends" in url:
            return httpx.Response(200, json=_dividend_payload("MSFT"))
        if url.rstrip("/").endswith("/ipo/calendar"):
            return httpx.Response(200, json=_ipo_payload("SHEIN"))
        return httpx.Response(200, json=_empty_payload())

    client = _client(handler)
    result = sync_events(http=client)
    client.close()

    assert result["rows"] >= 1
    envelope = outbox.read("events")
    assert envelope is not None
    assert envelope["job"] == "sync_events"
    assert envelope["schema"] == 1

    tickers = {item["ticker"] for item in envelope["items"]}
    assert "AAPL" in tickers  # earnings event
    assert "MSFT" in tickers  # dividend event
    assert "SHEIN" in tickers  # ipo event

    ids = {item["id"] for item in envelope["items"]}
    assert any(i.startswith("earnings:AAPL:") for i in ids)
    assert any(i.startswith("dividend:MSFT:2026-11-14") for i in ids)
    assert "ipo:SHEIN:2026-11-20" in ids


def test_sync_events_filters_non_universe(tmp_outbox, short_lookahead):
    def handler(request: httpx.Request) -> httpx.Response:
        url = str(request.url)
        if "/calendar/earnings" in url:
            return httpx.Response(200, json=_earnings_payload("ZZZZ", "Unknown Corp"))
        return httpx.Response(200, json=_empty_payload())

    client = _client(handler)
    result = sync_events(http=client)
    client.close()

    envelope = outbox.read("events")
    assert envelope is not None
    assert envelope["count"] == 0  # ZZZZ not in universe -> filtered
    assert result["rows"] == 0


def test_sync_events_dedupes_across_days(tmp_outbox, short_lookahead):
    def handler(request: httpx.Request) -> httpx.Response:
        url = str(request.url)
        if "/calendar/earnings" in url:
            return httpx.Response(200, json=_earnings_payload("NVDA", "NVIDIA Corp."))
        return httpx.Response(200, json=_empty_payload())

    client = _client(handler)
    sync_events(http=client)
    client.close()

    envelope = outbox.read("events")
    assert envelope is not None
    # 2 lookahead days -> 2 distinct dates -> 2 distinct earnings ids
    assert envelope["count"] == 2
    ids = [item["id"] for item in envelope["items"]]
    assert len(ids) == len(set(ids))


def test_sync_events_partial_source_failure(tmp_outbox, short_lookahead):
    """One calendar failing should not prevent the others from publishing."""

    def handler(request: httpx.Request) -> httpx.Response:
        url = str(request.url)
        if "/calendar/earnings" in url:
            return httpx.Response(500)  # earnings endpoint down
        if "/calendar/dividends" in url:
            return httpx.Response(200, json=_dividend_payload("AAPL"))
        return httpx.Response(200, json=_empty_payload())

    client = _client(handler)
    sync_events(http=client)
    client.close()

    envelope = outbox.read("events")
    assert envelope is not None
    assert envelope["count"] >= 1  # dividend still published despite earnings failure
    ids = {item["id"] for item in envelope["items"]}
    assert any(i.startswith("dividend:AAPL:") for i in ids)
