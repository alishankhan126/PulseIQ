"""sync_news — RSS headlines (Yahoo per-ticker + MarketWatch/CNBC) -> outbox/news.json.

Freshness is a hard rule: only items published within NEWS_MAX_AGE_HOURS
(24h) are kept, and unparseable timestamps count as stale (refused). Each
universe ticker is capped at MAX_NEWS_PER_TICKER (newest first); market-wide
headlines are tagged with config.MARKET_TICKER. The local store journal
dedupes across polls so the job summary reports genuinely-new items, while
the publish itself always carries the full fresh window (idempotent upsert
on the backend, resilient if the backend was down).
"""

from __future__ import annotations

import logging
from collections.abc import Callable
from datetime import timedelta

from .. import config
from ..freshness import is_fresh, parse_dt
from ..http import PoliteHttp
from ..models import NewsItem
from ..outbox import publish
from ..sources import rss_feeds
from ..sources.rss_feeds import RssEntry
from ..store import Store
from . import job

logger = logging.getLogger(__name__)

FRESH = timedelta(hours=config.NEWS_MAX_AGE_HOURS)


def _fetch(label: str, fetcher: Callable[[], list[RssEntry]]) -> list[RssEntry]:
    try:
        return fetcher()
    except Exception as exc:
        logger.warning("%s fetch failed: %s", label, exc)
        return []


def _fresh_entries(entries: list[RssEntry]) -> list[RssEntry]:
    """Keep entries with a parseable timestamp inside the freshness window,
    newest first. Missing/unparseable timestamps are stale by policy."""
    fresh: list[tuple[str, RssEntry]] = []
    for entry in entries:
        dt = parse_dt(entry.published_at)
        if dt is None or not is_fresh(dt, FRESH):
            continue
        fresh.append((dt.isoformat(), entry))
    fresh.sort(key=lambda pair: pair[0], reverse=True)
    return [entry for _, entry in fresh]


def _to_items(entries: list[RssEntry], ticker: str, cap: int) -> list[NewsItem]:
    items: list[NewsItem] = []
    for entry in _fresh_entries(entries)[:cap]:
        items.append(
            NewsItem(
                ticker=ticker,
                title=entry.title,
                url=entry.url,
                source=entry.source,
                published_at=parse_dt(entry.published_at).isoformat(),  # type: ignore[union-attr]
                summary=entry.summary,
            )
        )
    return items


def _ticker_entries(client: PoliteHttp, ticker: str) -> list[RssEntry]:
    """Yahoo per-ticker primary; Google News fallback when Yahoo has nothing fresh."""
    yahoo = _fetch(f"yahoo:{ticker}", lambda: rss_feeds.fetch_yahoo_ticker_news(client, ticker))
    if _fresh_entries(yahoo):
        return yahoo
    return _fetch(
        f"google-news:{ticker}",
        lambda: rss_feeds.fetch_google_news(client, f"{ticker} stock"),
    )


@job("sync_news", "RSS headlines (Yahoo per-ticker + MarketWatch/CNBC) -> outbox/news.json")
def sync_news(http: PoliteHttp | None = None) -> dict:
    client = http or PoliteHttp()
    own_client = http is None
    try:
        cap = config.MAX_NEWS_PER_TICKER
        items: list[NewsItem] = []

        for ticker in config.UNIVERSE:
            items.extend(_to_items(_ticker_entries(client, ticker), ticker, cap))

        market_entries: list[RssEntry] = []
        market_entries += _fetch("marketwatch", lambda: rss_feeds.fetch_marketwatch(client))
        market_entries += _fetch("cnbc", lambda: rss_feeds.fetch_cnbc(client))
        items.extend(_to_items(market_entries, config.MARKET_TICKER, cap))

        # Same URL+title can arrive from two feeds; keep the first (ticker-tagged)
        # occurrence so a shared story keeps its ticker attribution.
        by_id: dict[str, NewsItem] = {}
        for item in items:
            by_id.setdefault(item.item_id, item)
        unique = list(by_id.values())

        with Store() as store:
            new_to_journal = store.insert_news(unique)
            store.prune_news(config.NEWS_JOURNAL_RETENTION_DAYS)

        publish(
            "news",
            [item.to_dict() for item in unique],
            job="sync_news",
            stale_check=("published_at", FRESH),
        )
        return {
            "rows": len(unique),
            "message": (
                f"published {len(unique)} fresh headlines "
                f"({new_to_journal} new to the journal, window {config.NEWS_MAX_AGE_HOURS}h)"
            ),
        }
    finally:
        if own_client:
            client.close()
