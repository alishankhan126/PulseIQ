from __future__ import annotations

from datetime import date, timedelta

import httpx
import pytest

from pulseiq_scrape import config, outbox
from pulseiq_scrape.freshness import utcnow
from pulseiq_scrape.http import PoliteHttp
from pulseiq_scrape.jobs.sync_leadership import sync_leadership
from pulseiq_scrape.models import NewsItem
from pulseiq_scrape.store import Store

TODAY = date.today().isoformat()
OLD_FILING = (date.today() - timedelta(days=400)).isoformat()

TICKERS_JSON = {
    "0": {"cik_str": 320193, "ticker": "AAPL", "title": "Apple Inc."},
    "1": {"cik_str": 1318605, "ticker": "TSLA", "title": "Tesla, Inc."},
}

AAPL_DOC = """
<html><body>
<div>Item 5.02 Departure of Directors or Principal Officers; Election of
Directors; Appointment of Principal Officers.</div>
<p>Effective September 1, 2026, <b>Jane Roe</b> resigned as Chief Financial
Officer of the Company, and the Board appointed <b>John Doe</b> as the new
Chief Financial Officer.</p>
</body></html>
"""

TSLA_DOC = """
<html><body>
<div>Item 5.02 Election of Directors.</div>
<p>On October 1, 2026, the Board elected Alex Kim as a director of the
Company, effective immediately.</p>
</body></html>
"""


def _submissions(rows: dict[str, list]) -> dict:
    return {"filings": {"recent": rows}}


SUBMISSIONS = {
    320193: _submissions(
        {
            "form": ["8-K", "8-K", "8-K"],
            "filingDate": [TODAY, OLD_FILING, TODAY],
            "accessionNumber": ["0001140361-26-015711", "0001140361-25-000999", "0001140361-26-015712"],
            "items": ["5.02,9.01", "5.02,9.01", "2.02"],
            "primaryDocument": ["doc_new.htm", "doc_old.htm", "doc_earnings.htm"],
            "primaryDocDescription": ["8-K", "8-K", "8-K"],
        }
    ),
    1318605: _submissions(
        {
            "form": ["8-K"],
            "filingDate": [TODAY],
            "accessionNumber": ["0001318605-26-000001"],
            "items": ["5.02"],
            "primaryDocument": ["tsla502.htm"],
            "primaryDocDescription": ["8-K"],
        }
    ),
}

DOCS = {"doc_new.htm": AAPL_DOC, "tsla502.htm": TSLA_DOC}


def _client(handler) -> PoliteHttp:
    return PoliteHttp(
        min_interval=0,
        max_retries=1,
        transport=httpx.MockTransport(handler),
    )


@pytest.fixture()
def small_universe(monkeypatch):
    # SHEIN is not SEC-registered -> must be skipped without a request.
    monkeypatch.setattr(config, "UNIVERSE", ["AAPL", "TSLA", "SHEIN"])
    monkeypatch.setattr(config, "LEADERSHIP_FILING_LOOKBACK_DAYS", 30)


def _router(*, sec_down: bool = False, calls: list[str] | None = None):
    calls = calls if calls is not None else []

    def handler(request: httpx.Request) -> httpx.Response:
        url = str(request.url)
        calls.append(url)
        if sec_down:
            return httpx.Response(500)
        if "company_tickers.json" in url:
            return httpx.Response(200, json=TICKERS_JSON)
        if "/submissions/CIK" in url:
            cik = int(url.split("CIK")[1][:10])
            payload = SUBMISSIONS.get(cik)
            if payload is None:
                return httpx.Response(404)
            return httpx.Response(200, json=payload)
        if "/Archives/edgar/data/" in url:
            name = url.rsplit("/", 1)[-1]
            doc = DOCS.get(name)
            if doc is None:
                return httpx.Response(404)
            return httpx.Response(200, text=doc)
        return httpx.Response(404)

    return handler, calls


def test_sync_leadership_edgar_path_publishes_events(tmp_outbox, small_universe):
    handler, calls = _router()
    client = _client(handler)
    result = sync_leadership(http=client)
    client.close()

    envelope = outbox.read("leadership")
    assert envelope is not None
    assert envelope["job"] == "sync_leadership"
    assert envelope["schema"] == 1
    assert envelope["count"] == result["rows"] == 2  # AAPL + TSLA, no news rows

    by_id = {item["id"]: item for item in envelope["items"]}
    aapl = by_id["leadership:AAPL:0001140361-26-015711"]
    assert aapl["type"] == "leadership"
    assert aapl["company_id"] == "aapl"
    assert aapl["ticker"] == "AAPL"
    assert aapl["date"] == TODAY
    assert aapl["status"] == "completed"
    assert aapl["source"] == "sec-edgar"
    assert "Jane Roe" in aapl["description"]  # real SEC body text
    data = aapl["data"]
    assert data["role"] == "Chief Financial Officer"
    assert data["outgoingPerson"] == "Jane Roe"
    assert data["incomingPerson"] == "John Doe"
    assert data["effectiveDate"] == "2026-09-01"
    assert data["form"] == "8-K"
    assert data["documentUrl"].endswith("doc_new.htm")

    tsla = by_id["leadership:TSLA:0001318605-26-000001"]
    assert tsla["data"]["role"] == "Director / Board"
    assert tsla["data"]["incomingPerson"] == "Alex Kim"
    assert tsla["data"]["effectiveDate"] == TODAY  # fallback to filing date

    # stale (400d) and non-5.02 filings excluded; SHEIN never requested
    assert not any("0001140361-25-000999" in url for url in calls)
    assert not any("doc_earnings" in url for url in calls)
    assert not any("SHEIN" in url.upper() for url in calls)
    assert "0 EDGAR 8-K" not in result["message"]
    assert "2 EDGAR 8-K" in result["message"]


def test_sync_leadership_news_path_classifies_headlines(tmp_outbox, small_universe):
    fresh = utcnow().isoformat()
    with Store() as store:
        store.insert_news(
            [
                NewsItem(
                    ticker="AAPL",
                    title="Apple CFO Jane Roe to step down",
                    url="https://x.test/departure",
                    source="Yahoo",
                    published_at=fresh,
                ),
                NewsItem(
                    ticker="TSLA",
                    title="Tesla agrees to buy battery startup",
                    url="https://x.test/merger",
                    source="Google News",
                    published_at=fresh,
                ),
                NewsItem(
                    ticker="AAPL",
                    title="Apple beats revenue estimates",
                    url="https://x.test/plain",
                    source="Yahoo",
                    published_at=fresh,
                ),
            ]
        )

    handler, _ = _router(sec_down=True)  # news path must survive EDGAR being down
    client = _client(handler)
    result = sync_leadership(http=client)
    client.close()

    envelope = outbox.read("leadership")
    assert envelope is not None
    assert envelope["count"] == result["rows"] == 2

    by_id = {item["id"]: item for item in envelope["items"]}
    departure = next(i for i in by_id.values() if i["type"] == "leadership")
    assert departure["source"] == "news"
    assert departure["ticker"] == "AAPL"
    assert departure["data"]["role"] == "Chief Financial Officer"
    assert departure["data"]["outgoingPerson"] == "Jane Roe"

    merger = next(i for i in by_id.values() if i["type"] == "merger")
    assert merger["ticker"] == "TSLA"
    assert "battery startup" in merger["title"]
    assert merger["source_url"] == "https://x.test/merger"

    assert "0 EDGAR 8-K, 2 headline signals" in result["message"]


def test_sync_leadership_news_path_respects_age_window(tmp_outbox, small_universe):
    stale = (utcnow() - timedelta(days=5)).isoformat()
    with Store() as store:
        store.insert_news(
            [
                NewsItem(
                    ticker="AAPL",
                    title="Apple CFO Jane Roe to step down",
                    url="https://x.test/old-departure",
                    source="Yahoo",
                    published_at=stale,
                )
            ]
        )

    handler, _ = _router(sec_down=True)
    client = _client(handler)
    result = sync_leadership(http=client)
    client.close()

    envelope = outbox.read("leadership")
    assert envelope is not None
    assert envelope["count"] == result["rows"] == 0  # 5d old > 3d window


def test_sync_leadership_idempotent_event_ids(tmp_outbox, small_universe):
    fresh = utcnow().isoformat()
    with Store() as store:
        store.insert_news(
            [
                NewsItem(
                    ticker="AAPL",
                    title="Apple CFO Jane Roe to step down",
                    url="https://x.test/departure",
                    source="Yahoo",
                    published_at=fresh,
                )
            ]
        )

    handler, _ = _router()
    client = _client(handler)
    sync_leadership(http=client)
    first_ids = sorted(
        item["id"] for item in outbox.read("leadership")["items"]
    )
    sync_leadership(http=client)
    second_ids = sorted(
        item["id"] for item in outbox.read("leadership")["items"]
    )
    client.close()

    assert first_ids == second_ids


def test_sync_leadership_empty_when_no_signals_and_sec_down(tmp_outbox, small_universe):
    handler, _ = _router(sec_down=True)
    client = _client(handler)
    result = sync_leadership(http=client)
    client.close()

    envelope = outbox.read("leadership")
    assert envelope is not None
    assert envelope["count"] == 0
    assert result["rows"] == 0
