from __future__ import annotations

import httpx

from pulseiq_scrape.http import PoliteHttp
from pulseiq_scrape.sources import rss_feeds

YAHOO_XML = """<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>Yahoo! Finance: AAPL News</title>
<item>
  <description>Behind the gains lies a troubling contradiction.</description>
  <guid isPermaLink="false">06979dd2-8ded-32b2-94b0-cbc5c4573a54</guid>
  <link>https://www.thestreet.com/technology/apple-story</link>
  <pubDate>Tue, 27 Oct 2026 05:07:00 +0000</pubDate>
  <title>Apple headline</title>
</item>
<item>
  <guid isPermaLink="false">no-link-item</guid>
  <pubDate>Tue, 27 Oct 2026 04:00:00 +0000</pubDate>
  <title>Missing link - must be skipped</title>
</item>
</channel></rss>"""

MARKETWATCH_XML = """<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>MarketWatch.com - Top Stories</title>
<item>
  <guid isPermaLink="false">WP-MKTW-0005305151</guid>
  <title>MW story</title>
  <description>MW summary.</description>
  <link>https://www.marketwatch.com/story/mw-story</link>
  <pubDate>Tue, 27 Oct 2026 09:02:00 GMT</pubDate>
</item>
</channel></rss>"""

CNBC_XML = """<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>US Top News and Analysis</title>
<item>
  <link>https://www.cnbc.com/2026/10/27/nvidia-invest-meta.html</link>
  <guid isPermaLink="false">108467883</guid>
  <title>Nvidia to invest in Meta</title>
  <description><![CDATA[Meta announced plans to raise capital.]]></description>
  <pubDate>Tue, 27 Oct 2026 09:07:41 GMT</pubDate>
</item>
</channel></rss>"""

GOOGLE_XML = """<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>Google News</title>
<item>
  <title>NVDA story - Publisher</title>
  <link>https://news.google.com/rss/articles/nvda-story</link>
  <guid isPermaLink="false">https://news.google.com/rss/articles/nvda-story</guid>
  <pubDate>Tue, 27 Oct 2026 06:30:00 GMT</pubDate>
  <source url="https://www.reuters.com/">Reuters</source>
</item>
</channel></rss>"""

GARBAGE = "this is not xml at all <><><"


def _client(handler) -> PoliteHttp:
    return PoliteHttp(
        min_interval=0,
        max_retries=1,
        transport=httpx.MockTransport(handler),
    )


def test_parse_feed_yahoo_fields():
    entries = rss_feeds.parse_feed(YAHOO_XML, "Yahoo Finance")
    # item without a link is skipped
    assert len(entries) == 1
    entry = entries[0]
    assert entry.title == "Apple headline"
    assert entry.url == "https://www.thestreet.com/technology/apple-story"
    assert entry.source == "Yahoo Finance"
    assert entry.published_at == "2026-10-27T05:07:00+00:00"
    assert entry.summary.startswith("Behind the gains")
    assert entry.guid == "06979dd2-8ded-32b2-94b0-cbc5c4573a54"


def test_parse_feed_cdata_description():
    entries = rss_feeds.parse_feed(CNBC_XML, "CNBC")
    assert len(entries) == 1
    assert entries[0].summary == "Meta announced plans to raise capital."
    assert entries[0].guid == "108467883"
    assert entries[0].published_at == "2026-10-27T09:07:41+00:00"


def test_parse_feed_google_source_element_wins():
    entries = rss_feeds.parse_feed(GOOGLE_XML, "Google News")
    assert len(entries) == 1
    assert entries[0].source == "Reuters"  # publisher from <source>, not the feed name


def test_parse_feed_garbage_returns_empty():
    assert rss_feeds.parse_feed(GARBAGE, "X") == []
    assert rss_feeds.parse_feed("", "X") == []


def test_parse_feed_missing_pubdate_yields_empty_timestamp():
    xml = """<?xml version="1.0"?><rss version="2.0"><channel>
    <item><title>T</title><link>https://x.test/a</link></item>
    </channel></rss>"""
    entries = rss_feeds.parse_feed(xml, "X")
    assert len(entries) == 1
    assert entries[0].published_at == ""  # freshness layer treats this as stale


def test_fetch_yahoo_ticker_news_sends_symbol_param():
    seen: dict[str, str] = {}

    def handler(request: httpx.Request) -> httpx.Response:
        seen["url"] = str(request.url)
        seen["symbol"] = request.url.params.get("s", "")
        return httpx.Response(200, text=YAHOO_XML)

    client = _client(handler)
    entries = rss_feeds.fetch_yahoo_ticker_news(client, "AAPL")
    client.close()

    assert seen["symbol"] == "AAPL"
    assert "feeds.finance.yahoo.com" in seen["url"]
    assert entries[0].source == "Yahoo Finance"


def test_fetch_marketwatch_and_cnbc_defaults():
    def handler(request: httpx.Request) -> httpx.Response:
        if "dowjones.io" in str(request.url):
            return httpx.Response(200, text=MARKETWATCH_XML)
        return httpx.Response(200, text=CNBC_XML)

    client = _client(handler)
    mw = rss_feeds.fetch_marketwatch(client)
    cnbc = rss_feeds.fetch_cnbc(client)
    client.close()

    assert mw[0].source == "MarketWatch"
    assert mw[0].published_at == "2026-10-27T09:02:00+00:00"  # GMT -> UTC
    assert cnbc[0].source == "CNBC"
    assert cnbc[0].title == "Nvidia to invest in Meta"


def test_fetch_google_news_sends_query_params():
    seen: dict[str, str] = {}

    def handler(request: httpx.Request) -> httpx.Response:
        seen["q"] = request.url.params.get("q", "")
        seen["ceid"] = request.url.params.get("ceid", "")
        return httpx.Response(200, text=GOOGLE_XML)

    client = _client(handler)
    entries = rss_feeds.fetch_google_news(client, "NVDA stock")
    client.close()

    assert seen["q"] == "NVDA stock"
    assert seen["ceid"] == "US:en"
    assert entries[0].source == "Reuters"
