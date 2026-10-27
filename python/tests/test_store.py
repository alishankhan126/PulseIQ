from __future__ import annotations

from datetime import timedelta

from pulseiq_scrape.freshness import utcnow
from pulseiq_scrape.models import NewsItem, PriceBar
from pulseiq_scrape.store import Store


def _item(ticker: str, title: str, url: str, hours_old: float = 1) -> NewsItem:
    published = (utcnow() - timedelta(hours=hours_old)).isoformat()
    return NewsItem(
        ticker=ticker,
        title=title,
        url=url,
        source="test",
        published_at=published,
    )


def test_insert_news_dedupes(tmp_path):
    store = Store(tmp_path / "scraper.db")
    try:
        fresh = _item("AAPL", "Headline A", "https://example.com/a")
        n1 = store.insert_news([fresh, fresh])  # same id twice in one call
        assert n1 == 1
        # re-inserting the same item later is a no-op
        n2 = store.insert_news([fresh])
        assert n2 == 0
        assert store.news_count() == 1
        # different ticker adds up
        other = _item("NVDA", "Headline B", "https://example.com/b")
        assert store.insert_news([other]) == 1
        assert store.news_count("NVDA") == 1
    finally:
        store.close()


def test_insert_news_empty_list(tmp_path):
    store = Store(tmp_path / "scraper.db")
    try:
        assert store.insert_news([]) == 0
    finally:
        store.close()


def test_upsert_bars_idempotent_and_updates(tmp_path):
    store = Store(tmp_path / "scraper.db")
    try:
        bar = PriceBar(
            ticker="NVDA",
            date="2026-10-24",
            open=180,
            high=185,
            low=178,
            close=183.5,
            volume=1000,
            as_of="2026-10-24T20:00:00+00:00",
        )
        assert store.upsert_bars([bar]) == 1
        assert store.price_count() == 1
        # same (ticker, date) with new close → upsert, count still 1
        updated = PriceBar(
            ticker="NVDA",
            date="2026-10-24",
            open=180,
            high=186,
            low=177,
            close=185.0,
            volume=1200,
            as_of="2026-10-24T21:00:00+00:00",
        )
        assert store.upsert_bars([updated]) == 1
        assert store.price_count() == 1
    finally:
        store.close()


def test_record_and_last_runs(tmp_path):
    store = Store(tmp_path / "scraper.db")
    try:
        store.record_run("sync_news", "2026-10-26T10:00:00+00:00",
                         "2026-10-26T10:00:05+00:00", "ok", rows_written=3)
        store.record_run("sync_news", "2026-10-26T11:00:00+00:00",
                         "2026-10-26T11:00:05+00:00", "error",
                         rows_written=0, error="boom")
        store.record_run("sync_prices", "2026-10-26T10:30:00+00:00",
                         "2026-10-26T10:30:02+00:00", "ok", rows_written=13)
        runs = {row["job"]: row for row in store.last_runs()}
        assert set(runs) == {"sync_news", "sync_prices"}
        # latest run per job wins
        assert runs["sync_news"]["status"] == "error"
        assert runs["sync_news"]["error"] == "boom"
        assert runs["sync_prices"]["rows_written"] == 13
    finally:
        store.close()


def test_last_runs_empty(tmp_path):
    store = Store(tmp_path / "scraper.db")
    try:
        assert store.last_runs() == []
    finally:
        store.close()
