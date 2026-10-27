from __future__ import annotations

import httpx

from pulseiq_scrape.http import PoliteHttp
from pulseiq_scrape.sources import nasdaq_calendar


def _client(handler) -> PoliteHttp:
    return PoliteHttp(min_interval=0, transport=httpx.MockTransport(handler))


def test_fetch_earnings_parses_rows():
    payload = {
        "data": {
            "rows": [
                {
                    "symbol": "AAPL",
                    "name": "Apple Inc.",
                    "epsForecast": "$2.35",
                    "time": "time-post-market",
                    "noOfEsts": "42",
                    "fiscalQuarterEnding": "Sep/2026",
                    "lastYearEPS": "$2.18",
                }
            ]
        },
        "status": {"rCode": 200},
    }

    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json=payload)

    with _client(handler) as http:
        rows = nasdaq_calendar.fetch_earnings(http, "2026-11-05")
    assert len(rows) == 1
    assert rows[0]["symbol"] == "AAPL"


def test_fetch_earnings_empty_on_non_200_status():
    payload = {"data": None, "status": {"rCode": 400, "bCodeMessage": "bad date"}}

    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json=payload)

    with _client(handler) as http:
        assert nasdaq_calendar.fetch_earnings(http, "2026-11-05") == []


def test_fetch_earnings_missing_data_returns_empty():
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json={"status": {"rCode": 200}})

    with _client(handler) as http:
        assert nasdaq_calendar.fetch_earnings(http, "2026-11-05") == []


def test_fetch_earnings_non_dict_rows_filtered():
    payload = {
        "data": {"rows": [{"symbol": "AAPL"}, "not-a-dict", None]},
        "status": {"rCode": 200},
    }

    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json=payload)

    with _client(handler) as http:
        rows = nasdaq_calendar.fetch_earnings(http, "2026-11-05")
    assert len(rows) == 1


def test_fetch_dividends_unwraps_nested_calendar_rows():
    payload = {
        "data": {
            "calendar": {
                "asOf": "Thu, Nov 5, 2026",
                "rows": [
                    {
                        "symbol": "MSFT",
                        "companyName": "Microsoft Corp.",
                        "dividend_Rate": 0.83,
                        "dividend_Ex_Date": "11/14/2026",
                    }
                ],
            },
            "timeframe": {"start": "11/05/2026", "end": "11/05/2026"},
        },
        "status": {"rCode": 200},
    }

    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json=payload)

    with _client(handler) as http:
        rows = nasdaq_calendar.fetch_dividends(http, "2026-11-14")
    assert len(rows) == 1
    assert rows[0]["symbol"] == "MSFT"


def test_fetch_upcoming_ipos_no_date_param():
    """The IPO calendar rejects a date param — fetch takes none and reads
    data.upcoming.rows."""
    payload = {
        "data": {
            "priced": {"asOf": None, "rows": [{"proposedTickerSymbol": "OLD1"}]},
            "upcoming": {
                "asOf": None,
                "rows": [
                    {
                        "proposedTickerSymbol": "NEWCO",
                        "companyName": "New Co Inc.",
                        "proposedExchange": "NASDAQ",
                        "proposedSharePrice": "16.00",
                        "sharesOffered": "10,000,000",
                    }
                ],
            },
            "month": 10,
            "year": 2026,
        },
        "status": {"rCode": 200},
    }

    def handler(request: httpx.Request) -> httpx.Response:
        assert len(request.url.params) == 0  # no date/month params sent
        return httpx.Response(200, json=payload)

    with _client(handler) as http:
        rows = nasdaq_calendar.fetch_upcoming_ipos(http)
    assert len(rows) == 1
    assert rows[0]["proposedTickerSymbol"] == "NEWCO"  # upcoming, not priced


def test_fetch_upcoming_ipos_empty_when_missing_sections():
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json={"data": None, "status": {"rCode": 200}})

    with _client(handler) as http:
        assert nasdaq_calendar.fetch_upcoming_ipos(http) == []
