"""Freshness helpers — the pipeline refuses stale data.

Rules:
- An item is fresh only if its timestamp is within ``max_age`` of now.
- Items with a missing/unparseable timestamp are treated as STALE (refused).
- Future-dated timestamps are allowed (event dates, calendar entries).
"""

from __future__ import annotations

from datetime import UTC, date, datetime, timedelta
from typing import Any

RFC_822 = "%a, %d %b %Y %H:%M:%S %z"

DateTimeLike = datetime | str | int | float | None


def utcnow() -> datetime:
    return datetime.now(UTC)


def parse_dt(value: DateTimeLike) -> datetime | None:
    """Parse common timestamp shapes into timezone-aware UTC.

    Accepts: datetime, ISO-8601 string (incl. ``Z`` and ``YYYY-MM-DD``),
    RFC 822 string (RSS), or a POSIX epoch number. Naive values are assumed
    UTC. Returns ``None`` when the value cannot be interpreted.
    """
    if value is None:
        return None
    if isinstance(value, datetime):
        dt = value
    elif isinstance(value, (int, float)):
        dt = datetime.fromtimestamp(value, UTC)
    elif isinstance(value, str):
        text = value.strip()
        if not text:
            return None
        try:
            dt = datetime.fromisoformat(text.replace("Z", "+00:00"))
        except ValueError:
            for fmt in (RFC_822, "%Y-%m-%d"):
                try:
                    dt = datetime.strptime(text, fmt)
                    break
                except ValueError:
                    continue
            else:
                return None
    else:
        return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=UTC)
    return dt.astimezone(UTC)


def is_fresh(value: DateTimeLike, max_age: timedelta, *, now: datetime | None = None) -> bool:
    ts = parse_dt(value)
    if ts is None:
        return False
    reference = now or utcnow()
    return (reference - ts) <= max_age


def age_of(value: DateTimeLike, *, now: datetime | None = None) -> timedelta | None:
    ts = parse_dt(value)
    if ts is None:
        return None
    return (now or utcnow()) - ts


def drop_stale(
    items: list[Any],
    key: str,
    max_age: timedelta,
    *,
    now: datetime | None = None,
) -> tuple[list[Any], int]:
    """Split items on freshness. ``key`` is a dict key or attribute name.

    Returns ``(kept, dropped_count)``.
    """

    def read(item: Any) -> Any:
        if isinstance(item, dict):
            return item.get(key)
        return getattr(item, key, None)

    kept: list[Any] = []
    dropped = 0
    for item in items:
        if is_fresh(read(item), max_age, now=now):
            kept.append(item)
        else:
            dropped += 1
    return kept, dropped


def upcoming_business_days(count: int, *, today: date | None = None) -> list[str]:
    """Return the next ``count`` business days (Mon-Fri) as YYYY-MM-DD strings."""
    current = today or date.today()
    days: list[str] = []
    while len(days) < count:
        if current.weekday() < 5:
            days.append(current.isoformat())
        current += timedelta(days=1)
    return days
