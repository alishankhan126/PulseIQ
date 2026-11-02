from __future__ import annotations

import httpx
import pytest

from pulseiq_scrape import config, outbox
from pulseiq_scrape.http import PoliteHttp
from pulseiq_scrape.jobs.sync_profiles import sector_from_sic_description, sync_profiles

TICKERS = {
    "0": {"cik_str": 320193, "ticker": "AAPL", "title": "Apple Inc."},
    "1": {"cik_str": 1318605, "ticker": "TSLA", "title": "Tesla, Inc."},
}
PROFILES = {
    320193: {
        "name": "Apple Inc.",
        "sic": "3571",
        "sicDescription": "Electronic Computers",
        "exchanges": ["Nasdaq"],
    },
    1318605: {
        "name": "Tesla, Inc.",
        "sic": "3711",
        "sicDescription": "Motor Vehicles & Passenger Car Bodies",
        "exchanges": ["Nasdaq"],
    },
}


def _client(handler) -> PoliteHttp:
    return PoliteHttp(
        min_interval=0,
        max_retries=1,
        transport=httpx.MockTransport(handler),
    )


def test_sync_profiles_publishes_official_metadata(tmp_outbox, monkeypatch):
    monkeypatch.setattr(config, "UNIVERSE", ["AAPL", "TSLA", "SHEIN"])

    def handler(request: httpx.Request) -> httpx.Response:
        url = str(request.url)
        if "company_tickers.json" in url:
            return httpx.Response(200, json=TICKERS)
        if "/submissions/CIK" in url:
            cik = int(url.split("/CIK")[1].split(".")[0])
            return httpx.Response(200, json=PROFILES[cik])
        return httpx.Response(404)

    client = _client(handler)
    result = sync_profiles(http=client)
    client.close()

    envelope = outbox.read("profiles")
    assert envelope is not None
    assert envelope["job"] == "sync_profiles"
    assert envelope["count"] == result["rows"] == 2
    assert "1 not SEC-registered" in result["message"]
    by_ticker = {item["ticker"]: item for item in envelope["items"]}
    assert by_ticker["AAPL"]["cik"] == 320193
    assert by_ticker["AAPL"]["sic"] == "3571"
    assert by_ticker["AAPL"]["sic_description"] == "Electronic Computers"
    assert by_ticker["AAPL"]["exchange"] == "NASDAQ"
    assert by_ticker["AAPL"]["sector"] == "technology"
    assert by_ticker["TSLA"]["sector"] == "consumer"
    assert "description" not in by_ticker["AAPL"]
    assert by_ticker["AAPL"]["profile_updated_at"]


def test_sync_profiles_reports_partial_upstream_failures(tmp_outbox, monkeypatch):
    monkeypatch.setattr(config, "UNIVERSE", ["AAPL", "TSLA"])

    def handler(request: httpx.Request) -> httpx.Response:
        url = str(request.url)
        if "company_tickers.json" in url:
            return httpx.Response(200, json=TICKERS)
        if "CIK0000320193" in url:
            return httpx.Response(200, json=PROFILES[320193])
        if "/submissions/CIK" in url:
            return httpx.Response(500)
        return httpx.Response(404)

    client = _client(handler)
    result = sync_profiles(http=client)
    client.close()

    envelope = outbox.read("profiles")
    assert envelope is not None
    assert envelope["count"] == 1
    assert "1 fetch failures" in result["message"]


def test_sync_profiles_raises_when_no_company_profiles_can_be_fetched(tmp_outbox, monkeypatch):
    monkeypatch.setattr(config, "UNIVERSE", ["AAPL"])

    def handler(request: httpx.Request) -> httpx.Response:
        if "company_tickers.json" in str(request.url):
            return httpx.Response(200, json=TICKERS)
        return httpx.Response(500)

    client = _client(handler)
    with pytest.raises(RuntimeError, match="failed for all 1 registered companies"):
        sync_profiles(http=client)
    client.close()
    assert outbox.read("profiles") is None


@pytest.mark.parametrize(
    ("description", "expected"),
    [
        ("Biological Products", "healthcare"),
        ("National Commercial Banks", "finance"),
        ("Electric Services", "utilities"),
        ("Real Estate Investment Trusts", "real_estate"),
        ("Unknown SEC SIC Description", None),
    ],
)
def test_sector_from_sic_description_maps_only_known_categories(description, expected):
    assert sector_from_sic_description(description) == expected
