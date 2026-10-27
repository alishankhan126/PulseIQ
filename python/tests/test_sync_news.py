from __future__ import annotations

from datetime import timedelta

import httpx
import pytest

from pulseiq_scrape import config, outbox
from pulseiq_scrape.freshness import utcnow
from pulseiq_scrape.http import PoliteHttp
from pulseiq_scrape.jobs.sync_news import sync_news

FRESH_DATE = (utcnow() - timedelta(hours=1)).strftime("%a, %d %b %Y %H:%M:%S +0000")
FRESH_DATE_2 = (utcnow() - timedelta(hours=2)).strftime("%a, %d %b %Y %H:%M:%S +0000")
FRESH_DATE_3 = (utcnow() - timedelta(hours=3)).strftime("%a, %d %b %Y %H:%M:%S +0000")
STALE_DATE = (utcnow() - timedelta(hours=48)).strftime("%a, %d %b %Y %H:%M:%S +0000")

EMPTY_RSS = '<?xml version="1.0"?><rss version="2.0"><channel></channel></rss>'


def _rss(items: list[tuple[str, str, str, str]]) -> str:
    """items: (title, link, pubdate, description)."""
    body = "".join(
        f"<item><title>{title}</title><link>{url}</link>"
        f"<pubDate>{pub}</pubDate><description>{desc}</description></item>"
        for title, url, pub, desc in items
    )
    return f'<?xml version="1.0"?><rss version="2.0"><channel>{body}</channel></rss>'


def _client(handler) -> PoliteHttp:
    return PoliteHttp(
        min_interval=0,
        max_retries=1,
        transport=httpx.MockTransport(handler),
    )


@pytest.fixture()
def small_universe(monkeypatch):
    monkeypatch.setattr(config, "UNIVERSE", ["AAPL", "TSLA"])


def _router(
    *,
    yahoo: dict[str, str] | None = None,
    google: str | None = None,
    marketwatch: str | None = None,
    cnbc: str | None = None,
    google_queries: list[str] | None = None,
):
    """Build a MockTransport handler routing by feed host."""
    yahoo = yahoo or {}
    google_queries = google_queries if google_queries is not None else []

    def handler(request: httpx.Request) -> httpx.Response:
        url = str(request.url)
        if "feeds.finance.yahoo.com" in url:
            symbol = request.url.params.get("s", "")
            return httpx.Response(200, text=yahoo.get(symbol, EMPTY_RSS))
        if "news.google.com" in url:
            google_queries.append(request.url.params.get("q", ""))
            return httpx.Response(200, text=google or EMPTY_RSS)
        if "dowjones.io" in url:  # MarketWatch feed host
            if marketwatch is None:
                return httpx.Response(500)
            return httpx.Response(200, text=marketwatch)
        if "cnbc.com" in url:
            if cnbc is None:
                return httpx.Response(500)
            return httpx.Response(200, text=cnbc)
        return httpx.Response(404)

    return handler, google_queries


def test_sync_news_publishes_fresh_tagged_items(tmp_outbox, small_universe):
    yahoo = {
        "AAPL": _rss(
            [
                ("AAPL fresh 1", "https://x.test/a1", FRESH_DATE, "d"),
                ("AAPL stale", "https://x.test/a-stale", STALE_DATE, "d"),
                ("Shared story", "https://x.test/shared", FRESH_DATE, "d"),
            ]
        ),
        "TSLA": EMPTY_RSS,  # no yahoo items -> google fallback
    }
    google = _rss([("TSLA via Google", "https://x.test/g1", FRESH_DATE, "d")])
    mw = _rss(
        [
            ("MW fresh", "https://x.test/mw1", FRESH_DATE_2, "d"),
            ("MW stale", "https://x.test/mw-stale", STALE_DATE, "d"),
        ]
    )
    # CNBC re-runs the AAPL "Shared story" (same url+title) -> dedupe keeps AAPL tag
    cnbc = _rss([("Shared story", "https://x.test/shared", FRESH_DATE, "d")])

    handler, _ = _router(yahoo=yahoo, google=google, marketwatch=mw, cnbc=cnbc)
    client = _client(handler)
    result = sync_news(http=client)
    client.close()

    envelope = outbox.read("news")
    assert envelope is not None
    assert envelope["job"] == "sync_news"
    assert envelope["schema"] == 1
    assert envelope["count"] == result["rows"]

    titles = {item["title"] for item in envelope["items"]}
    assert "AAPL fresh 1" in titles
    assert "TSLA via Google" in titles
    assert "MW fresh" in titles
    assert "Shared story" in titles
    assert "AAPL stale" not in titles  # 48h old -> refused
    assert "MW stale" not in titles

    by_title = {item["title"]: item for item in envelope["items"]}
    assert by_title["AAPL fresh 1"]["ticker"] == "AAPL"
    assert by_title["TSLA via Google"]["ticker"] == "TSLA"
    assert by_title["MW fresh"]["ticker"] == config.MARKET_TICKER

    # shared story appears once, ticker-tagged (AAPL wins over CNBC re-run)
    shared = [i for i in envelope["items"] if i["title"] == "Shared story"]
    assert len(shared) == 1
    assert shared[0]["ticker"] == "AAPL"

    urls = [item["url"] for item in envelope["items"]]
    assert len(urls) == len(set(urls))
    assert envelope["dropped_stale"] == 0  # pre-filtered; safety net sees none


def test_sync_news_google_fallback_only_when_yahoo_empty(tmp_outbox, small_universe):
    yahoo = {"AAPL": _rss([("AAPL story", "https://x.test/a1", FRESH_DATE, "d")])}
    google = _rss([("Fallback story", "https://x.test/g1", FRESH_DATE, "d")])

    handler, queries = _router(yahoo=yahoo, google=google)
    client = _client(handler)
    sync_news(http=client)
    client.close()

    assert "AAPL stock" not in queries  # yahoo had fresh items -> no fallback
    assert "TSLA stock" in queries  # yahoo empty -> fallback used

    envelope = outbox.read("news")
    assert envelope is not None
    titles = {item["title"] for item in envelope["items"]}
    assert "AAPL story" in titles
    assert "Fallback story" in titles  # published under TSLA


def test_sync_news_per_ticker_cap_newest_first(tmp_outbox, small_universe, monkeypatch):
    monkeypatch.setattr(config, "MAX_NEWS_PER_TICKER", 2)
    yahoo = {
        "AAPL": _rss(
            [
                ("Newest", "https://x.test/n1", FRESH_DATE, "d"),
                ("Middle", "https://x.test/n2", FRESH_DATE_2, "d"),
                ("Oldest fresh", "https://x.test/n3", FRESH_DATE_3, "d"),
            ]
        ),
    }

    handler, _ = _router(yahoo=yahoo)
    client = _client(handler)
    sync_news(http=client)
    client.close()

    envelope = outbox.read("news")
    assert envelope is not None
    aapl = [i for i in envelope["items"] if i["ticker"] == "AAPL"]
    assert [i["title"] for i in aapl] == ["Newest", "Middle"]


def test_sync_news_journal_dedupe_counts_new_only(tmp_outbox, small_universe):
    yahoo = {"AAPL": _rss([("Story", "https://x.test/s1", FRESH_DATE, "d")])}
    handler, _ = _router(yahoo=yahoo)

    client = _client(handler)
    first = sync_news(http=client)
    second = sync_news(http=client)
    client.close()

    assert first["rows"] == 1
    assert "1 new to the journal" in first["message"]
    # second run republishes (backend was maybe down) but journal knows it
    assert second["rows"] == 1
    assert "0 new to the journal" in second["message"]


def test_sync_news_partial_source_failure(tmp_outbox, small_universe):
    yahoo = {"AAPL": _rss([("AAPL story", "https://x.test/a1", FRESH_DATE, "d")])}
    cnbc = _rss([("CNBC story", "https://x.test/c1", FRESH_DATE, "d")])
    # marketwatch=None -> 500

    handler, _ = _router(yahoo=yahoo, marketwatch=None, cnbc=cnbc)
    client = _client(handler)
    result = sync_news(http=client)
    client.close()

    assert result["rows"] >= 1
    envelope = outbox.read("news")
    assert envelope is not None
    titles = {item["title"] for item in envelope["items"]}
    assert "AAPL story" in titles
    assert "CNBC story" in titles


def test_sync_news_unparseable_timestamp_refused(tmp_outbox, small_universe):
    yahoo = {"AAPL": _rss([("Bad date", "https://x.test/b1", "not-a-date", "d")])}

    handler, _ = _router(yahoo=yahoo)
    client = _client(handler)
    sync_news(http=client)
    client.close()

    envelope = outbox.read("news")
    assert envelope is not None
    assert envelope["count"] == 0
