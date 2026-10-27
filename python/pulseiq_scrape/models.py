"""Domain models shared across sources, jobs and the outbox."""

from __future__ import annotations

import hashlib
from dataclasses import asdict, dataclass, field
from datetime import datetime
from typing import Any

from .freshness import utcnow


def iso(dt: datetime | None = None) -> str:
    return (dt or utcnow()).isoformat()


def news_hash(url: str, title: str) -> str:
    """Stable identity for a headline (dedupe key across polls)."""
    payload = f"{url.strip()}|{title.strip().lower()}"
    return hashlib.sha1(payload.encode("utf-8")).hexdigest()[:16]


@dataclass(slots=True)
class NewsItem:
    ticker: str
    title: str
    url: str
    source: str
    published_at: str
    summary: str = ""
    item_id: str = ""
    scraped_at: str = field(default_factory=iso)

    def __post_init__(self) -> None:
        if not self.item_id:
            self.item_id = news_hash(self.url, self.title)

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


@dataclass(slots=True)
class PriceBar:
    ticker: str
    date: str  # YYYY-MM-DD
    open: float
    high: float
    low: float
    close: float
    volume: float
    as_of: str
    scraped_at: str = field(default_factory=iso)

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


@dataclass(slots=True)
class ScrapedEvent:
    id: str
    type: str  # ipo | earnings | leadership | dividend | merger
    company_id: str
    ticker: str
    title: str
    date: str  # YYYY-MM-DD
    status: str  # upcoming | completed
    description: str
    tags: list[str]
    data: dict[str, Any]  # type-specific payload (earnings_data / ipo_data / ...)
    source: str
    source_url: str
    sentiment: str | None = None
    scraped_at: str = field(default_factory=iso)

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)
