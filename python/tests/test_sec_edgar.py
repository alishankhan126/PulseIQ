from __future__ import annotations

import httpx
import pytest

from pulseiq_scrape.http import PoliteHttp
from pulseiq_scrape.sources import sec_edgar

TICKERS_JSON = {
    "0": {"cik_str": 320193, "ticker": "AAPL", "title": "Apple Inc."},
    "1": {"cik_str": 1318605, "ticker": "TSLA", "title": "Tesla, Inc."},
    "2": {"cik_str": 789019, "ticker": "", "title": "No Ticker Row"},
    "3": {"ticker": "NOCIK", "title": "Missing CIK Row"},
    "4": "garbage-row",
}

DOC_HTML = """
<html><head><title>8-K</title></head><body>
<div>Item 5.02 Departure of Directors or Principal Officers; Election of
Directors; Appointment of Principal Officers.</div>
<p>On April 20, 2026, the Board accepted the resignation of <b>Jane Roe</b>
as Chief Financial Officer &amp; the search for a replacement began.</p>
</body></html>
"""


def _client(handler) -> PoliteHttp:
    return PoliteHttp(
        min_interval=0,
        max_retries=1,
        transport=httpx.MockTransport(handler),
    )


def test_fetch_ticker_ciks_parses_and_skips_bad_rows(tmp_outbox):
    def handler(request: httpx.Request) -> httpx.Response:
        assert "company_tickers.json" in str(request.url)
        return httpx.Response(200, json=TICKERS_JSON)

    client = _client(handler)
    mapping = sec_edgar.fetch_ticker_ciks(client)
    client.close()

    assert mapping == {"AAPL": 320193, "TSLA": 1318605}


def test_fetch_ticker_ciks_non_dict_payload_returns_empty(tmp_outbox):
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json=[1, 2, 3])

    client = _client(handler)
    assert sec_edgar.fetch_ticker_ciks(client) == {}
    client.close()


def test_sec_requests_require_non_placeholder_contact_before_network(tmp_outbox, monkeypatch):
    calls: list[str] = []

    def handler(request: httpx.Request) -> httpx.Response:
        calls.append(str(request.url))
        return httpx.Response(200, json=TICKERS_JSON)

    monkeypatch.setattr(
        sec_edgar.config,
        "SEC_USER_AGENT",
        "PulseIQ FYP Student pulseiq.student@example.com",
    )
    client = _client(handler)
    with pytest.raises(RuntimeError, match="real contact email"):
        sec_edgar.fetch_ticker_ciks(client)
    client.close()

    assert calls == []


def test_fetch_ticker_ciks_uses_cache_on_second_call(tmp_outbox):
    calls: list[str] = []

    def handler(request: httpx.Request) -> httpx.Response:
        calls.append(str(request.url))
        return httpx.Response(200, json=TICKERS_JSON)

    client = _client(handler)
    first = sec_edgar.fetch_ticker_ciks(client)
    second = sec_edgar.fetch_ticker_ciks(client)
    client.close()

    assert first == second
    assert len(calls) == 1  # 24h cache serves the repeat


def test_fetch_company_profile_parses_identity_metadata(tmp_outbox):
    payload = {
        "name": "Example Corp.",
        "sic": "3571",
        "sicDescription": "Electronic Computers",
        "exchanges": ["Nasdaq"],
    }

    def handler(request: httpx.Request) -> httpx.Response:
        assert "/submissions/CIK0000320193.json" in str(request.url)
        return httpx.Response(200, json=payload)

    client = _client(handler)
    profile = sec_edgar.fetch_company_profile(client, 320193)
    client.close()

    assert profile == {
        "cik": 320193,
        "name": "Example Corp.",
        "sic": "3571",
        "sic_description": "Electronic Computers",
        "exchange": "Nasdaq",
    }


def test_fetch_company_profile_rejects_payload_without_company_name(tmp_outbox):
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json={"sic": "3571"})

    client = _client(handler)
    with pytest.raises(ValueError, match="has no company name"):
        sec_edgar.fetch_company_profile(client, 320193)
    client.close()


def test_fetch_recent_filings_flattens_parallel_arrays(tmp_outbox):
    payload = {
        "filings": {
            "recent": {
                "form": ["8-K", "10-Q", "8-K"],
                "filingDate": ["2026-10-01", "2026-09-15", "2026-08-01"],
                "accessionNumber": ["0001-26-0001", "0001-26-0002", "0001-26-0003"],
                "items": ["5.02,9.01", "", "2.02"],
                "primaryDocument": ["doc1.htm", "doc2.htm", "doc3.htm"],
                "primaryDocDescription": ["8-K", "10-Q", "8-K"],
            }
        }
    }

    def handler(request: httpx.Request) -> httpx.Response:
        assert "/submissions/CIK0000320193.json" in str(request.url)
        return httpx.Response(200, json=payload)

    client = _client(handler)
    filings = sec_edgar.fetch_recent_filings(client, 320193)
    client.close()

    assert len(filings) == 3
    assert filings[0] == {
        "form": "8-K",
        "filing_date": "2026-10-01",
        "accession": "0001-26-0001",
        "items": "5.02,9.01",
        "primary_document": "doc1.htm",
        "description": "8-K",
    }
    assert filings[1]["items"] == ""
    assert filings[2]["items"] == "2.02"


def test_fetch_recent_filings_tolerates_missing_arrays(tmp_outbox):
    # items/primaryDocument/description absent (present in the real API, but
    # the flattener must not crash on drift); accession still required.
    payload = {"filings": {"recent": {
        "form": ["8-K"],
        "filingDate": ["2026-10-01"],
        "accessionNumber": ["0001-26-0009"],
    }}}

    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json=payload)

    client = _client(handler)
    filings = sec_edgar.fetch_recent_filings(client, 320193)
    client.close()

    assert len(filings) == 1
    assert filings[0]["items"] == ""
    assert filings[0]["primary_document"] == ""


def test_fetch_recent_filings_skips_rows_without_accession(tmp_outbox):
    payload = {"filings": {"recent": {
        "form": ["8-K"],
        "filingDate": ["2026-10-01"],
    }}}

    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json=payload)

    client = _client(handler)
    # no accession -> no usable filing identity/url -> row skipped
    assert sec_edgar.fetch_recent_filings(client, 320193) == []
    client.close()


def test_fetch_recent_filings_malformed_payload_returns_empty(tmp_outbox):
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json={"filings": "nope"})

    client = _client(handler)
    assert sec_edgar.fetch_recent_filings(client, 320193) == []
    client.close()


def test_extract_item_502_snippet_strips_header_tags_and_entities():
    snippet = sec_edgar.extract_item_502_snippet(DOC_HTML)
    assert snippet.startswith("On April 20, 2026")
    assert "Item 5.02" not in snippet
    assert "<b>" not in snippet
    assert "&amp;" not in snippet
    assert "Jane Roe" in snippet
    assert snippet.endswith(".")  # sentence-final period kept


def test_extract_item_502_snippet_missing_item_returns_empty():
    assert sec_edgar.extract_item_502_snippet("<html><body>Item 2.02 only</body></html>") == ""
    assert sec_edgar.extract_item_502_snippet("") == ""


def test_extract_item_502_snippet_caps_length():
    long_body = "Item 5.02 Departure of Directors. " + ("word " * 500)
    snippet = sec_edgar.extract_item_502_snippet(long_body)
    assert len(snippet) <= 600


def test_fetch_item_502_snippet_fetches_document(tmp_outbox):
    def handler(request: httpx.Request) -> httpx.Response:
        url = str(request.url)
        assert "/Archives/edgar/data/320193/" in url
        assert url.endswith("doc.htm")
        return httpx.Response(200, text=DOC_HTML)

    client = _client(handler)
    snippet = sec_edgar.fetch_item_502_snippet(
        client, 320193, "0001140361-26-015711", "doc.htm"
    )
    client.close()

    assert "Jane Roe" in snippet


def test_fetch_item_502_snippet_no_document_returns_empty(tmp_outbox):
    def handler(request: httpx.Request) -> httpx.Response:
        raise AssertionError("must not fetch without a primary document")

    client = _client(handler)
    assert sec_edgar.fetch_item_502_snippet(client, 320193, "0001-26-0001", "") == ""
    client.close()


def test_filing_url_drops_dashes_from_accession():
    url = sec_edgar.filing_url(320193, "0001140361-26-015711", "doc.htm")
    assert url == "https://www.sec.gov/Archives/edgar/data/320193/000114036126015711/doc.htm"
