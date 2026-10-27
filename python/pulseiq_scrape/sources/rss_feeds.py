"""RSS news feeds: Yahoo Finance per-ticker, MarketWatch + CNBC market-wide,
Google News per-ticker fallback.

Verified against the live feeds (2026-10-27):

- Yahoo Finance: ``feeds.finance.yahoo.com/rss/2.0/headline?s={T}&region=US&lang=en-US``
  -> ``rss.channel.item[]`` (guid isPermaLink=false UUID, RFC822 pubDate +0000).
- MarketWatch: ``feeds.content.dowjones.io/public/rss/mw_topstories``
  -> ``item[]`` (guid ``WP-MKTW-*``, pubDate ending in GMT).
- CNBC US Top News: ``search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=100003114``
  -> ``item[]`` (numeric guid, CDATA descriptions).
- Google News search: ``news.google.com/rss/search?q=...&hl=en-US&gl=US&ceid=US:en``
  -> ``item[]`` with a ``<source url=...>Publisher</source>`` element.

Yahoo's per-ticker feed is primary; Google News is the fallback when Yahoo
returns no fresh items for a ticker (yfinance's news endpoint 401s without
a cookie crumb, so RSS is the reliable keyless path). All parsers are
defensive: bad XML, missing fields and empty feeds yield empty lists.
"""

from __future__ import annotations

import logging
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Any

import feedparser

from ..http import PoliteHttp

logger = logging.getLogger(__name__)

YAHOO_TICKER_URL = "https://feeds.finance.yahoo.com/rss/2.0/headline"
GOOGLE_NEWS_URL = "https://news.google.com/rss/search"
MARKETWATCH_URL = "https://feeds.content.dowjones.io/public/rss/mw_topstories"
CNBC_URL = "https://search.cnbc.com/rs/search/combinedcms/view.xml"
CNBC_TOP_NEWS_ID = "100003114"

_CACHE_TTL_SEC = 900  # feeds are polled every 15 min (sync_news cadence)


@dataclass(frozen=True, slots=True)
class RssEntry:
    title: str
    url: str
    source: str
    published_at: str  # ISO-8601 UTC, or "" when the feed gave nothing parseable
    summary: str = ""
    guid: str = ""


def _published_iso(entry: Any) -> str:
    """RFC822 pubDate -> ISO-8601 UTC; falls back to the raw string, then ""."""
    for key in ("published_parsed", "updated_parsed"):
        parsed = entry.get(key)
        if parsed:
            try:
                return datetime(*parsed[:6], tzinfo=UTC).isoformat()
            except (TypeError, ValueError):
                continue
    for key in ("published", "updated"):
        raw = entry.get(key)
        if isinstance(raw, str) and raw.strip():
            return raw.strip()
    return ""


def _entry_source(entry: Any, default_source: str) -> str:
    """Google News carries the publisher in a <source> element; others don't."""
    source = entry.get("source")
    title = source.get("title") if isinstance(source, dict) else None
    if isinstance(title, str) and title.strip():
        return title.strip()
    return default_source


def parse_feed(text: str, default_source: str) -> list[RssEntry]:
    """Parse RSS/Atom text into entries. Never raises on bad input."""
    try:
        feed = feedparser.parse(text)
    except Exception as exc:  # feedparser is lenient, but never trust a parser
        logger.warning("feed parse failed for %s: %s", default_source, exc)
        return []
    entries: list[RssEntry] = []
    for raw in feed.get("entries", []):
        title = str(raw.get("title") or "").strip()
        url = str(raw.get("link") or "").strip()
        if not title or not url:
            continue
        entries.append(
            RssEntry(
                title=title,
                url=url,
                source=_entry_source(raw, default_source),
                published_at=_published_iso(raw),
                summary=str(raw.get("summary") or "").strip(),
                guid=str(raw.get("id") or raw.get("guid") or "").strip(),
            )
        )
    return entries


def fetch_yahoo_ticker_news(http: PoliteHttp, ticker: str) -> list[RssEntry]:
    text = http.get_text(
        YAHOO_TICKER_URL,
        params={"s": ticker, "region": "US", "lang": "en-US"},
        cache=True,
        cache_ttl_sec=_CACHE_TTL_SEC,
    )
    return parse_feed(text, "Yahoo Finance")


def fetch_google_news(http: PoliteHttp, query: str) -> list[RssEntry]:
    text = http.get_text(
        GOOGLE_NEWS_URL,
        params={"q": query, "hl": "en-US", "gl": "US", "ceid": "US:en"},
        cache=True,
        cache_ttl_sec=_CACHE_TTL_SEC,
    )
    return parse_feed(text, "Google News")


def fetch_marketwatch(http: PoliteHttp) -> list[RssEntry]:
    text = http.get_text(MARKETWATCH_URL, cache=True, cache_ttl_sec=_CACHE_TTL_SEC)
    return parse_feed(text, "MarketWatch")


def fetch_cnbc(http: PoliteHttp) -> list[RssEntry]:
    text = http.get_text(
        CNBC_URL,
        params={"partnerId": "wrss01", "id": CNBC_TOP_NEWS_ID},
        cache=True,
        cache_ttl_sec=_CACHE_TTL_SEC,
    )
    return parse_feed(text, "CNBC")
