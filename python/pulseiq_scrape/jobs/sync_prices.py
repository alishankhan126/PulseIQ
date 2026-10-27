"""sync_prices — Yahoo daily OHLCV bars -> outbox/prices.json.

Fetches one 1mo daily-chart payload per universe ticker and per index, maps it
to ``PriceBar`` rows, upserts them into the local journal (idempotent by
(ticker, date)), and publishes the full window every run. Publishing the whole
window keeps the backend resilient to downtime; the backend upserts by
(ticker, date) so repeated publishes are idempotent.

Bars are historical facts, not time-sensitive events, so there is no
freshness drop here — the backend importer re-checks *envelope* age instead.
"""

from __future__ import annotations

import logging

from .. import config, transform
from ..http import HttpError, PoliteHttp
from ..models import PriceBar
from ..outbox import publish
from ..sources import yahoo_prices
from ..store import Store
from . import job

logger = logging.getLogger(__name__)


def _symbols() -> list[str]:
    """Universe tickers + market indices, uppercased and de-duplicated."""
    seen: dict[str, None] = {}
    for sym in [*config.UNIVERSE, *config.INDICES]:
        seen.setdefault(sym.upper(), None)
    return list(seen)


@job("sync_prices", "Yahoo daily OHLCV bars -> outbox/prices.json")
def sync_prices(http: PoliteHttp | None = None) -> dict:
    client = http or PoliteHttp()
    own_client = http is None
    try:
        bars: list[PriceBar] = []
        fetched = 0
        for symbol in _symbols():
            try:
                payload = yahoo_prices.fetch_chart(client, symbol, config.PRICES_RANGE)
            except HttpError as exc:
                if exc.status_code == 404:
                    logger.debug("no chart for %s (unknown symbol)", symbol)
                else:
                    logger.warning("chart fetch failed for %s: %s", symbol, exc)
                continue
            except Exception as exc:
                logger.warning("chart fetch failed for %s: %s", symbol, exc)
                continue
            symbol_bars = transform.yahoo_chart_to_bars(symbol, payload)
            if symbol_bars:
                fetched += 1
            bars.extend(symbol_bars)

        with Store() as store:
            store.upsert_bars(bars)

        publish("prices", [bar.to_dict() for bar in bars], job="sync_prices")
        return {
            "rows": len(bars),
            "message": (
                f"published {len(bars)} daily bars for {fetched}/{len(_symbols())} symbols "
                f"(range {config.PRICES_RANGE})"
            ),
        }
    finally:
        if own_client:
            client.close()
