from datetime import timedelta

import pytest

from pulseiq_scrape import config
from pulseiq_scrape.freshness import utcnow
from pulseiq_scrape.jobs import score_sentiment as sentiment_job
from pulseiq_scrape.models import NewsItem
from pulseiq_scrape.outbox import read
from pulseiq_scrape.store import Store


def _insert_fresh_news() -> None:
    item = NewsItem(
        ticker="AAPL",
        title="Apple beats earnings expectations",
        url="https://example.com/aapl-earnings",
        source="Test News",
        published_at=(utcnow() - timedelta(hours=1)).isoformat(),
        summary="Strong growth and an improved outlook.",
        item_id="test-aapl-earnings",
    )
    with Store() as store:
        assert store.insert_news([item]) == 1


def test_job_scores_journal_rows_and_publishes_outbox(monkeypatch, tmp_path):
    monkeypatch.setattr(config, "STORE_DB_PATH", tmp_path / "scraper.db")
    monkeypatch.setattr(config, "OUTBOX_DIR", tmp_path / "outbox")
    monkeypatch.setattr(config, "ALL_DIRS", (tmp_path / "outbox",))
    _insert_fresh_news()
    seen_texts: list[str] = []

    def fake_scorer(texts):
        seen_texts.extend(texts)
        return [{"label": "positive", "score": 0.8, "confidence": 0.9}]

    monkeypatch.setattr(sentiment_job, "score_texts", lambda texts: fake_scorer(texts))

    result = sentiment_job.score_sentiment()

    assert result == {"rows": 1, "message": "scored 1 fresh headlines"}
    assert seen_texts == ["Apple beats earnings expectations. Strong growth and an improved outlook."]

    envelope = read("news_sentiment")
    assert envelope is not None
    assert envelope["schema"] == 1
    assert envelope["job"] == "score_sentiment"
    assert envelope["count"] == 1
    assert envelope["items"] == [
        {
            "item_id": "test-aapl-earnings",
            "ticker": "AAPL",
            "label": "positive",
            "score": 0.8,
            "confidence": 0.9,
            "model": "ProsusAI/finbert",
            "scored_at": envelope["items"][0]["scored_at"],
        }
    ]

    with Store() as store:
        scored = store._conn.execute(
            "SELECT sentiment_label, sentiment_score, sentiment_confidence, sentiment_model, scored_at "
            "FROM news_items WHERE item_id = ?",
            ("test-aapl-earnings",),
        ).fetchone()
        assert scored["sentiment_label"] == "positive"
        assert scored["sentiment_score"] == 0.8
        assert scored["sentiment_confidence"] == 0.9
        assert scored["sentiment_model"] == "ProsusAI/finbert"
        assert scored["scored_at"] == envelope["items"][0]["scored_at"]
        assert store.unscored_news(since_hours=24) == []


def test_job_fails_loudly_when_model_is_unavailable(monkeypatch, tmp_path):
    monkeypatch.setattr(config, "STORE_DB_PATH", tmp_path / "scraper.db")
    monkeypatch.setattr(config, "OUTBOX_DIR", tmp_path / "outbox")
    _insert_fresh_news()
    monkeypatch.setattr(sentiment_job, "score_texts", lambda _texts: None)

    with pytest.raises(RuntimeError, match="FinBERT scorer unavailable"):
        sentiment_job.score_sentiment()

    assert read("news_sentiment") is None
    with Store() as store:
        assert len(store.unscored_news(since_hours=24)) == 1


def test_job_rejects_incomplete_model_batch(monkeypatch, tmp_path):
    monkeypatch.setattr(config, "STORE_DB_PATH", tmp_path / "scraper.db")
    monkeypatch.setattr(config, "OUTBOX_DIR", tmp_path / "outbox")
    _insert_fresh_news()
    monkeypatch.setattr(sentiment_job, "score_texts", lambda _texts: [])

    with pytest.raises(RuntimeError, match="returned 0 scores for 1 headlines"):
        sentiment_job.score_sentiment()

    assert read("news_sentiment") is None


def test_store_migrates_existing_news_table_and_marks_scored_rows(tmp_path):
    db_path = tmp_path / "legacy.db"
    with Store(db_path) as store:
        store._conn.execute(
            """
            CREATE TABLE legacy_news (
                item_id TEXT PRIMARY KEY,
                ticker TEXT NOT NULL,
                title TEXT NOT NULL,
                url TEXT NOT NULL,
                source TEXT NOT NULL DEFAULT '',
                published_at TEXT NOT NULL,
                scraped_at TEXT NOT NULL,
                summary TEXT NOT NULL DEFAULT ''
            )
            """
        )
        store._conn.execute("DROP TABLE news_items")
        store._conn.execute("ALTER TABLE legacy_news RENAME TO news_items")
        store._conn.execute(
            """
            INSERT INTO news_items
                (item_id, ticker, title, url, published_at, scraped_at, summary)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                "legacy-aapl",
                "AAPL",
                "Apple outlook",
                "https://example.com/legacy",
                (utcnow() - timedelta(hours=1)).isoformat(),
                utcnow().isoformat(),
                "Raised guidance.",
            ),
        )
        store._conn.commit()

        assert [row.item_id for row in store.unscored_news(since_hours=24)] == ["legacy-aapl"]
        assert store.mark_scored(
            [
                {
                    "item_id": "legacy-aapl",
                    "label": "positive",
                    "score": 0.5,
                    "confidence": 0.8,
                    "model": "ProsusAI/finbert",
                    "scored_at": utcnow().isoformat(),
                }
            ]
        ) == 1
        assert store.unscored_news(since_hours=24) == []
