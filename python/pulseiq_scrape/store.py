"""Local SQLite store: dedupe journal + job run history.

The store never touches the backend DB — the backend owns pulseiq.db via
sql.js. This store only tracks what this pipeline has already ingested so
repeated runs are idempotent.
"""

from __future__ import annotations

import sqlite3
from collections.abc import Sequence
from pathlib import Path
from typing import Any

from . import config
from .models import NewsItem, PriceBar


class Store:
    def __init__(self, path: Path | str | None = None) -> None:
        self._path = Path(path) if path is not None else config.STORE_DB_PATH
        self._path.parent.mkdir(parents=True, exist_ok=True)
        self._conn = sqlite3.connect(str(self._path), timeout=10)
        self._conn.row_factory = sqlite3.Row
        self._conn.execute("PRAGMA journal_mode=WAL")
        self._conn.execute("PRAGMA busy_timeout=5000")
        self._init_schema()
        self._conn.commit()

    def _init_schema(self) -> None:
        self._conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS news_items (
                item_id      TEXT PRIMARY KEY,
                ticker       TEXT NOT NULL,
                title        TEXT NOT NULL,
                url          TEXT NOT NULL,
                source       TEXT NOT NULL DEFAULT '',
                published_at TEXT NOT NULL,
                scraped_at   TEXT NOT NULL,
                summary      TEXT NOT NULL DEFAULT '',
                sentiment_label      TEXT,
                sentiment_score      REAL,
                sentiment_confidence REAL,
                sentiment_model      TEXT,
                scored_at            TEXT
            );
            CREATE TABLE IF NOT EXISTS price_bars (
                ticker    TEXT NOT NULL,
                date      TEXT NOT NULL,
                open      REAL NOT NULL,
                high      REAL NOT NULL,
                low       REAL NOT NULL,
                close     REAL NOT NULL,
                volume    REAL NOT NULL DEFAULT 0,
                as_of     TEXT NOT NULL,
                scraped_at TEXT NOT NULL,
                PRIMARY KEY (ticker, date)
            );
            CREATE TABLE IF NOT EXISTS job_runs (
                id           INTEGER PRIMARY KEY AUTOINCREMENT,
                job          TEXT NOT NULL,
                started_at   TEXT NOT NULL,
                finished_at  TEXT NOT NULL,
                status       TEXT NOT NULL,
                rows_written INTEGER NOT NULL DEFAULT 0,
                error        TEXT
            );
            CREATE INDEX IF NOT EXISTS idx_job_runs_job ON job_runs(job, started_at);
            """
        )

    def close(self) -> None:
        self._conn.close()

    def __enter__(self) -> Store:
        return self

    def __exit__(self, *exc: object) -> None:
        self.close()

    # -- news ------------------------------------------------------------------

    def insert_news(self, items: Sequence[NewsItem]) -> int:
        if not items:
            return 0
        ids = [item.item_id for item in items]
        existing: set[str] = set()
        for chunk_start in range(0, len(ids), 500):
            chunk = ids[chunk_start : chunk_start + 500]
            placeholders = ",".join("?" for _ in chunk)
            rows = self._conn.execute(
                f"SELECT item_id FROM news_items WHERE item_id IN ({placeholders})",
                tuple(chunk),
            ).fetchall()
            existing.update(row["item_id"] for row in rows)
        new_items = [
            item for item in {item.item_id: item for item in items}.values()
            if item.item_id not in existing
        ]
        if not new_items:
            return 0
        self._conn.executemany(
            """
            INSERT OR IGNORE INTO news_items
                (item_id, ticker, title, url, source, published_at, scraped_at, summary)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            [
                (
                    item.item_id,
                    item.ticker,
                    item.title,
                    item.url,
                    item.source,
                    item.published_at,
                    item.scraped_at,
                    item.summary,
                )
                for item in new_items
            ],
        )
        self._conn.commit()
        return len(new_items)

    def news_count(self, ticker: str | None = None) -> int:
        if ticker is None:
            row = self._conn.execute("SELECT COUNT(*) AS c FROM news_items").fetchone()
        else:
            row = self._conn.execute(
                "SELECT COUNT(*) AS c FROM news_items WHERE ticker = ?", (ticker,)
            ).fetchone()
        return int(row["c"]) if row else 0

    def _ensure_news_sentiment_columns(self) -> None:
        cols = {
            row["name"] for row in self._conn.execute("PRAGMA table_info(news_items)").fetchall()
        }
        missing = {
            "sentiment_label",
            "sentiment_score",
            "sentiment_confidence",
            "sentiment_model",
            "scored_at",
        } - cols
        if not missing:
            return
        for column, ddl in [
            ("sentiment_label", "TEXT"),
            ("sentiment_score", "REAL"),
            ("sentiment_confidence", "REAL"),
            ("sentiment_model", "TEXT"),
            ("scored_at", "TEXT"),
        ]:
            if column in missing:
                self._conn.execute(f"ALTER TABLE news_items ADD COLUMN {column} {ddl}")
        self._conn.commit()

    def unscored_news(self, *, since_hours: int, limit: int = 128) -> list[NewsItem]:
        self._ensure_news_sentiment_columns()
        rows = self._conn.execute(
            """
            SELECT *
            FROM news_items
            WHERE datetime(published_at) >= datetime('now', ?)
              AND (sentiment_score IS NULL OR sentiment_label IS NULL)
            ORDER BY published_at DESC
            LIMIT ?
            """,
            (f"-{int(since_hours)} hours", int(limit)),
        ).fetchall()
        return [
            NewsItem(
                ticker=row["ticker"],
                title=row["title"],
                url=row["url"],
                source=row["source"],
                published_at=row["published_at"],
                summary=row["summary"],
                item_id=row["item_id"],
                scraped_at=row["scraped_at"],
            )
            for row in rows
        ]

    def mark_scored(self, items: Sequence[dict[str, Any]]) -> int:
        self._ensure_news_sentiment_columns()
        if not items:
            return 0
        updated = 0
        for item in items:
            cursor = self._conn.execute(
                """
                UPDATE news_items
                SET sentiment_label = ?,
                    sentiment_score = ?,
                    sentiment_confidence = ?,
                    sentiment_model = ?,
                    scored_at = ?
                WHERE item_id = ?
                """,
                (
                    item.get("label"),
                    item.get("score"),
                    item.get("confidence"),
                    item.get("model"),
                    item.get("scored_at"),
                    item.get("item_id"),
                ),
            )
            updated += cursor.rowcount
        self._conn.commit()
        return updated

    def prune_news(self, older_than_days: int) -> int:
        """Drop journal rows older than ``older_than_days`` (hygiene for the
        long-running scheduler). Returns the number of rows removed."""
        cursor = self._conn.execute(
            "DELETE FROM news_items WHERE datetime(published_at) < datetime('now', ?)",
            (f"-{int(older_than_days)} days",),
        )
        self._conn.commit()
        return cursor.rowcount

    def recent_news(
        self,
        since_days: int,
        *,
        tickers: Sequence[str] | None = None,
        limit: int = 500,
    ) -> list[NewsItem]:
        """Journal rows published within ``since_days`` (newest first).

        Used by sync_leadership's headline-signal path: the news journal is
        the freshest in-process source of headlines, refreshed every 15 min
        by sync_news.
        """
        sql = (
            "SELECT * FROM news_items WHERE datetime(published_at) >= datetime('now', ?)"
        )
        params: list[Any] = [f"-{int(since_days)} days"]
        if tickers is not None:
            if not tickers:
                return []
            placeholders = ",".join("?" for _ in tickers)
            sql += f" AND ticker IN ({placeholders})"
            params.extend(tickers)
        sql += " ORDER BY published_at DESC LIMIT ?"
        params.append(int(limit))

        rows = self._conn.execute(sql, tuple(params)).fetchall()
        return [
            NewsItem(
                ticker=row["ticker"],
                title=row["title"],
                url=row["url"],
                source=row["source"],
                published_at=row["published_at"],
                summary=row["summary"],
                item_id=row["item_id"],
                scraped_at=row["scraped_at"],
            )
            for row in rows
        ]

    # -- prices ----------------------------------------------------------------

    def upsert_bars(self, bars: Sequence[PriceBar]) -> int:
        if not bars:
            return 0
        changed = 0
        for bar in bars:
            cursor = self._conn.execute(
                """
                INSERT INTO price_bars
                    (ticker, date, open, high, low, close, volume, as_of, scraped_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(ticker, date) DO UPDATE SET
                    open = excluded.open,
                    high = excluded.high,
                    low = excluded.low,
                    close = excluded.close,
                    volume = excluded.volume,
                    as_of = excluded.as_of,
                    scraped_at = excluded.scraped_at
                """,
                (
                    bar.ticker,
                    bar.date,
                    bar.open,
                    bar.high,
                    bar.low,
                    bar.close,
                    bar.volume,
                    bar.as_of,
                    bar.scraped_at,
                ),
            )
            if cursor.rowcount:
                changed += 1
        self._conn.commit()
        return changed

    def price_count(self, ticker: str | None = None) -> int:
        if ticker is None:
            row = self._conn.execute("SELECT COUNT(*) AS c FROM price_bars").fetchone()
        else:
            row = self._conn.execute(
                "SELECT COUNT(*) AS c FROM price_bars WHERE ticker = ?", (ticker,)
            ).fetchone()
        return int(row["c"]) if row else 0

    # -- job runs --------------------------------------------------------------

    def record_run(
        self,
        job: str,
        started_at: str,
        finished_at: str,
        status: str,
        rows_written: int = 0,
        error: str | None = None,
    ) -> None:
        self._conn.execute(
            """
            INSERT INTO job_runs (job, started_at, finished_at, status, rows_written, error)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (job, started_at, finished_at, status, rows_written, error),
        )
        self._conn.commit()

    def last_runs(self) -> list[dict]:
        rows = self._conn.execute(
            """
            SELECT job, started_at, finished_at, status, rows_written, error
            FROM (
                SELECT job, started_at, finished_at, status, rows_written, error,
                       ROW_NUMBER() OVER (PARTITION BY job ORDER BY started_at DESC, id DESC) AS rn
                FROM job_runs
            )
            WHERE rn = 1
            ORDER BY job
            """
        ).fetchall()
        return [dict(row) for row in rows]
