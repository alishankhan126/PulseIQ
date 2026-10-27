"""sync_leadership — SEC EDGAR 8-K item 5.02 + headline signals -> outbox/leadership.json.

Two complementary paths, published as one envelope (imported as `events` by
the backend's importEvents upsert, ``type='leadership' | 'merger'``):

1. **EDGAR filings** — per universe ticker, recent Form 8-K rows whose
   ``items`` field covers ``5.02`` (departure/election of directors,
   appointment of certain officers) inside
   ``LEADERSHIP_FILING_LOOKBACK_DAYS``. The filing document is fetched and
   the Item 5.02 body becomes the event description (real SEC language,
   best-effort role/people/effective-date extraction from it).
2. **Headline signals** — fresh rows from the local news journal (refilled
   every 15 min by ``sync_news``) classified by ``signals.classify_headline``;
   high-precision personnel/M&A verbs only. ``EVENT_NEWS_MAX_AGE_DAYS``
   (3d) is the hard freshness window for this path.

Path 1 needs no network when the ticker map is cached; path 2 is purely
local. Either path failing leaves the other publishing.
"""

from __future__ import annotations

import logging
from datetime import date, timedelta

from .. import config, transform
from ..http import PoliteHttp
from ..models import ScrapedEvent
from ..outbox import publish
from ..signals import classify_headline
from ..sources import sec_edgar
from ..store import Store
from . import job

logger = logging.getLogger(__name__)


def _filing_date(value: str) -> date | None:
    try:
        return date.fromisoformat(value) if value else None
    except ValueError:
        return None


@job("sync_leadership", "SEC EDGAR 8-K item 5.02 + headline signals -> outbox/leadership.json")
def sync_leadership(http: PoliteHttp | None = None) -> dict:
    if http is not None:
        client, own_client = http, False
    else:
        client, own_client = PoliteHttp(user_agent=config.SEC_USER_AGENT), True
    try:
        events: list[ScrapedEvent] = []

        # -- path 1: EDGAR 8-K item 5.02 ------------------------------------
        try:
            ciks = sec_edgar.fetch_ticker_ciks(client)
        except Exception as exc:
            logger.warning("sec ticker map fetch failed: %s", exc)
            ciks = {}

        cutoff = date.today() - timedelta(days=config.LEADERSHIP_FILING_LOOKBACK_DAYS)
        for ticker in config.UNIVERSE:
            cik = ciks.get(ticker)
            if cik is None:
                continue  # not SEC-registered (e.g. SHEIN on the LSE)
            try:
                filings = sec_edgar.fetch_recent_filings(client, cik)
            except Exception as exc:
                logger.warning("sec filings fetch failed for %s: %s", ticker, exc)
                continue
            for filing in filings:
                if filing["form"] != "8-K":
                    continue
                items = {part.strip() for part in filing["items"].split(",") if part.strip()}
                if "5.02" not in items:
                    continue
                filed = _filing_date(filing["filing_date"])
                if filed is None or filed < cutoff:
                    continue

                try:
                    snippet = sec_edgar.fetch_item_502_snippet(
                        client, cik, filing["accession"], filing["primary_document"]
                    )
                except Exception as exc:
                    logger.warning(
                        "sec document fetch failed for %s: %s", filing["accession"], exc
                    )
                    snippet = ""
                url = sec_edgar.filing_url(cik, filing["accession"], filing["primary_document"])
                events.append(transform.sec_8k_to_event(ticker, filing, snippet, cik, url))

        # -- path 2: headline signals from the news journal -------------------
        with Store() as store:
            recent = store.recent_news(
                config.EVENT_NEWS_MAX_AGE_DAYS, tickers=config.UNIVERSE
            )
        for item in recent:
            signal = classify_headline(item.title, item.summary)
            if signal is None:
                continue
            events.append(transform.signal_to_event(item, signal))

        # -- publish ---------------------------------------------------------
        by_id: dict[str, ScrapedEvent] = {}
        for event in events:
            by_id.setdefault(event.id, event)
        unique = list(by_id.values())

        publish("leadership", [event.to_dict() for event in unique], job="sync_leadership")
        from_edgar = sum(1 for event in unique if event.source == "sec-edgar")
        return {
            "rows": len(unique),
            "message": (
                f"published {len(unique)} events "
                f"({from_edgar} EDGAR 8-K, {len(unique) - from_edgar} headline signals)"
            ),
        }
    finally:
        if own_client:
            client.close()
