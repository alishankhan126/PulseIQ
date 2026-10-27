"""sync_events — Nasdaq earnings/dividend calendars + upcoming IPOs -> outbox/events.json."""

from __future__ import annotations

import logging

from .. import config, transform
from ..freshness import upcoming_business_days
from ..http import PoliteHttp
from ..models import ScrapedEvent
from ..outbox import publish
from ..sources import nasdaq_calendar
from . import job

logger = logging.getLogger(__name__)


@job("sync_events", "Nasdaq earnings/dividend calendars + IPOs -> outbox/events.json")
def sync_events(http: PoliteHttp | None = None) -> dict:
    client = http or PoliteHttp()
    own_client = http is None
    try:
        dates = upcoming_business_days(config.EVENTS_LOOKAHEAD_BUSINESS_DAYS)
        all_events: list[ScrapedEvent] = []

        for date_str in dates:
            try:
                rows = nasdaq_calendar.fetch_earnings(client, date_str)
                all_events.extend(transform.nasdaq_earnings_to_events(rows, date_str))
            except Exception as exc:
                logger.warning("earnings fetch failed for %s: %s", date_str, exc)

        for date_str in dates:
            try:
                rows = nasdaq_calendar.fetch_dividends(client, date_str)
                all_events.extend(transform.nasdaq_dividends_to_events(rows, date_str))
            except Exception as exc:
                logger.warning("dividend fetch failed for %s: %s", date_str, exc)

        # IPO calendar has no date-window query (single fetch per run);
        # rows without a parseable pricing date are skipped by the transform.
        try:
            ipo_rows = nasdaq_calendar.fetch_upcoming_ipos(client)
            all_events.extend(transform.nasdaq_ipos_to_events(ipo_rows))
        except Exception as exc:
            logger.warning("IPO fetch failed: %s", exc)

        universe = set(config.UNIVERSE)
        seen: set[str] = set()
        unique: list[dict] = []
        for ev in all_events:
            if ev.ticker not in universe or ev.id in seen:
                continue
            seen.add(ev.id)
            unique.append(ev.to_dict())

        publish("events", unique, job="sync_events")
        return {
            "rows": len(unique),
            "message": f"published {len(unique)} events across {len(dates)} business days",
        }
    finally:
        if own_client:
            client.close()
