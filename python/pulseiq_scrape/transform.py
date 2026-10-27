"""Transform raw Nasdaq rows into ScrapedEvent models.

Field names verified against the live API (2026-10-26):

- earnings rows: ``symbol``, ``name``, ``epsForecast`` (``"$2.95"``),
  ``time`` (``time-pre-market`` / ``time-post-market``),
  ``fiscalQuarterEnding`` (``Sep/2026``), ``noOfEsts``, ``lastYearEPS``
- dividend rows: ``symbol``, ``companyName``, ``dividend_Ex_Date``
  (``MM/DD/YYYY``), ``payment_Date``, ``dividend_Rate`` (float)
- ipo rows: ``proposedTickerSymbol``, ``companyName``, ``proposedExchange``,
  ``proposedSharePrice``, ``sharesOffered``, ``pricedDate``

Also maps Yahoo v8 chart payloads to ``PriceBar`` daily bars (verified
2026-10-27: ``chart.result[0].timestamp[]`` epoch seconds +
``indicators.quote[0].{open,high,low,close,volume}[]``, nullable values).

Leadership/mergers: SEC EDGAR 8-K item 5.02 filings and news-headline
signals (``signals.py``) become ``type='leadership'`` / ``type='merger'``
events with the client's ``LeadershipData`` payload shape.

Each function produces model instances with deterministic ids, lowercase
company_id mapping, and a type-specific ``data`` payload matching what the
client's ``parseEventRow`` expects.
"""

from __future__ import annotations

import re
from datetime import UTC, datetime
from typing import Any

from . import signals
from .freshness import parse_dt
from .models import NewsItem, PriceBar, ScrapedEvent, iso


def _float_or_none(value: Any) -> float | None:
    if value is None:
        return None
    try:
        return float(str(value).replace(",", "").replace("$", "").strip())
    except (ValueError, TypeError):
        return None


def _int_or_none(value: Any) -> int | None:
    f = _float_or_none(value)
    return int(f) if f is not None else None


def _us_date_to_iso(value: Any) -> str | None:
    """Parse ``MM/DD/YYYY`` (or ISO) into ``YYYY-MM-DD``; None when unparseable."""
    if value is None:
        return None
    text = str(value).strip()
    if not text:
        return None
    for fmt in ("%m/%d/%Y", "%Y-%m-%d"):
        try:
            return datetime.strptime(text, fmt).date().isoformat()
        except ValueError:
            continue
    return None


def _time_label(raw: Any) -> str:
    """Normalize Nasdaq ``time-*`` values: time-pre-market -> pre-market,
    time-after-hours -> after-hours, time-post-market -> post-market."""
    text = (raw or "").strip()
    if not text:
        return "time-not-supplied"
    if text.startswith("time-"):
        stripped = text[len("time-") :]
        if not stripped or stripped == "not-supplied":
            return "time-not-supplied"
        return stripped
    return text


def nasdaq_earnings_to_events(rows: list[dict[str, Any]], date: str) -> list[ScrapedEvent]:
    events: list[ScrapedEvent] = []
    for row in rows:
        ticker = (row.get("symbol") or row.get("ticker") or "").strip().upper()
        if not ticker:
            continue
        name = (row.get("name") or ticker).strip()
        period = (row.get("fiscalQuarterEnding") or row.get("fiscalQuarterEndTime") or "").strip()
        eps = _float_or_none(row.get("epsForecast"))
        raw_time = (row.get("time") or row.get("timeOfDay") or "").strip()
        time_label = _time_label(raw_time)
        no_of_ests = _int_or_none(row.get("noOfEsts"))
        last_year_eps = _float_or_none(row.get("lastYearEPS"))

        tags = ["earnings", time_label]
        if period:
            tags.append(period)

        events.append(
            ScrapedEvent(
                id=f"earnings:{ticker}:{date}",
                type="earnings",
                company_id=ticker.lower(),
                ticker=ticker,
                title=f"{ticker} Earnings ({period})" if period else f"{ticker} Earnings",
                date=date,
                status="upcoming",
                description=f"{name} is scheduled to report earnings on {date}.",
                tags=tags,
                data={
                    "period": period,
                    "expectedEPS": eps,
                    "timeOfDay": time_label,
                    "rawTime": raw_time,
                    "noOfEstimates": no_of_ests,
                    "lastYearEPS": last_year_eps,
                },
                source="nasdaq",
                source_url=f"https://www.nasdaq.com/market-activity/earnings/{ticker.lower()}",
            )
        )
    return events


def nasdaq_dividends_to_events(rows: list[dict[str, Any]], date: str) -> list[ScrapedEvent]:
    events: list[ScrapedEvent] = []
    for row in rows:
        ticker = (row.get("symbol") or row.get("ticker") or "").strip().upper()
        if not ticker:
            continue
        name = (row.get("companyName") or row.get("name") or ticker).strip()
        rate = _float_or_none(row.get("dividend_Rate") or row.get("dividendRate"))
        annual = _float_or_none(row.get("indicated_Annual_Dividend"))
        ex_date = _us_date_to_iso(row.get("dividend_Ex_Date")) or date
        pay_date = _us_date_to_iso(row.get("payment_Date")) or ""
        record_date = _us_date_to_iso(row.get("record_Date")) or ""

        description = f"{name} dividend ex-date on {ex_date}."
        if rate is not None:
            description = f"{name} dividend of ${rate:.4f}/share, ex-date {ex_date}."

        events.append(
            ScrapedEvent(
                id=f"dividend:{ticker}:{ex_date}",
                type="dividend",
                company_id=ticker.lower(),
                ticker=ticker,
                title=f"{ticker} Dividend Ex-Date",
                date=ex_date,
                status="upcoming",
                description=description,
                tags=["dividend"],
                data={
                    "dividendRate": rate,
                    "annualDividend": annual,
                    "exDate": ex_date,
                    "payDate": pay_date,
                    "recordDate": record_date,
                },
                source="nasdaq",
                source_url=f"https://www.nasdaq.com/market-activity/dividends/{ticker.lower()}",
            )
        )
    return events


def nasdaq_ipos_to_events(rows: list[dict[str, Any]]) -> list[ScrapedEvent]:
    """IPO rows carry no guaranteed date field; rows without a parseable date
    are skipped (an event the Events tab cannot place on a timeline)."""
    events: list[ScrapedEvent] = []
    for row in rows:
        ticker = (
            row.get("proposedTickerSymbol") or row.get("ticker") or ""
        ).strip().upper()
        if not ticker:
            continue
        date = None
        for key in ("expectedPricingDate", "pricingDate", "pricedDate", "filedDate"):
            date = _us_date_to_iso(row.get(key))
            if date:
                break
        if not date:
            continue

        company_name = (row.get("companyName") or ticker).strip()
        market = (row.get("proposedExchange") or row.get("Market") or "").strip()
        price = _float_or_none(row.get("proposedSharePrice"))
        shares = _int_or_none(row.get("sharesOffered"))
        status = "completed" if row.get("pricedDate") else "upcoming"

        events.append(
            ScrapedEvent(
                id=f"ipo:{ticker}:{date}",
                type="ipo",
                company_id=ticker.lower(),
                ticker=ticker,
                title=f"{company_name} IPO",
                date=date,
                status=status,
                description=f"{company_name} IPO on {market or 'Nasdaq'} ({date}).",
                tags=["ipo"] + ([market] if market else []),
                data={
                    "priceRange": {"low": price, "high": price},
                    "sharesOffered": shares,
                    "exchange": market,
                },
                source="nasdaq",
                source_url="https://www.nasdaq.com/market-activity/ipos",
            )
        )
    return events


def yahoo_chart_to_bars(ticker: str, payload: dict[str, Any]) -> list[PriceBar]:
    """Map a v8 chart payload to daily ``PriceBar`` rows.

    Rows with a null close are skipped (holidays / missing sessions). A null
    OHLC sibling of a valid close falls back to the close (flat bar) so the
    backend's NOT NULL columns stay satisfied. ``as_of`` is the meta
    ``regularMarketTime`` (falls back to the last bar timestamp).
    """
    chart = payload.get("chart") or {}
    results = chart.get("result") or []
    if not results or not isinstance(results[0], dict):
        return []
    result = results[0]
    timestamps: list[int] = list(result.get("timestamp") or [])
    quote_wrap = (result.get("indicators") or {}).get("quote") or [{}]
    quote = quote_wrap[0] if quote_wrap and isinstance(quote_wrap[0], dict) else {}

    def column(key: str) -> list[Any]:
        values = quote.get(key) or []
        return list(values) if isinstance(values, list) else []

    opens = column("open")
    highs = column("high")
    lows = column("low")
    closes = column("close")
    volumes = column("volume")

    meta = result.get("meta") or {}
    as_of = ""
    market_time = meta.get("regularMarketTime")
    if isinstance(market_time, (int, float)):
        as_of = datetime.fromtimestamp(market_time, UTC).isoformat()

    bars: list[PriceBar] = []
    for i, ts in enumerate(timestamps):
        close = _float_or_none(closes[i] if i < len(closes) else None)
        if close is None:
            continue
        open_ = _float_or_none(opens[i] if i < len(opens) else None)
        high = _float_or_none(highs[i] if i < len(highs) else None)
        low = _float_or_none(lows[i] if i < len(lows) else None)
        volume = _float_or_none(volumes[i] if i < len(volumes) else None)
        bar_as_of = as_of or datetime.fromtimestamp(ts, UTC).isoformat()
        bars.append(
            PriceBar(
                ticker=ticker.upper(),
                date=datetime.fromtimestamp(ts, UTC).date().isoformat(),
                open=open_ if open_ is not None else close,
                high=high if high is not None else close,
                low=low if low is not None else close,
                close=close,
                volume=volume if volume is not None else 0.0,
                as_of=bar_as_of,
                scraped_at=iso(),
            )
        )
    return bars


def _cap_title(text: str, cap: int = 100) -> str:
    text = re.sub(r"\s+", " ", text).strip()
    if len(text) <= cap:
        return text
    return text[: cap - 1].rsplit(" ", 1)[0] + "..."


def sec_8k_to_event(
    ticker: str,
    filing: dict[str, Any],
    snippet: str,
    cik: int,
    document_url: str,
) -> ScrapedEvent:
    """SEC EDGAR 8-K (item 5.02) -> ``type='leadership'`` event.

    Role/people/effective-date are extracted from the filing's own Item 5.02
    text when present (best effort — omitted fields stay absent in the UI);
    the snippet itself becomes the event description, so the card shows real
    SEC language, never invented text.
    """
    date = filing.get("filing_date") or datetime.now(UTC).date().isoformat()
    role = signals.detect_role(snippet) or "Executive Role / Board"
    outgoing, incoming = signals.extract_people(snippet)
    effective = signals.extract_effective_date(snippet, fallback=date)
    description = (
        snippet
        or f"{ticker} filed Form 8-K covering Item 5.02 (departure/election of "
        "directors, appointment of certain officers) on "
        f"{date}."
    )

    return ScrapedEvent(
        id=f"leadership:{ticker}:{filing.get('accession', '')}",
        type="leadership",
        company_id=ticker.lower(),
        ticker=ticker,
        title=f"{ticker} Leadership Change ({role})",
        date=date,
        status="completed",
        description=description,
        tags=["leadership", "8-K", "item 5.02"],
        data={
            "role": role,
            "outgoingPerson": outgoing,
            "incomingPerson": incoming,
            "effectiveDate": effective,
            "reason": _cap_title(description, 400),
            "form": "8-K",
            "items": filing.get("items", ""),
            "accession": filing.get("accession", ""),
            "filingDate": date,
            "cik": cik,
            "documentUrl": document_url,
        },
        source="sec-edgar",
        source_url=document_url,
    )


def signal_to_event(item: NewsItem, signal: signals.Signal) -> ScrapedEvent:
    """Fresh headline + classified signal -> leadership/merger event.

    The headline itself is the title (it is the real, human-written event
    statement); ``item_id`` keys the deterministic id so re-classification of
    the same story is idempotent.
    """
    published = parse_dt(item.published_at)
    date = published.date().isoformat() if published else datetime.now(UTC).date().isoformat()
    headline = _cap_title(item.title)
    attribution = f"{headline} ({item.source})"

    if signal.event_type == "merger":
        return ScrapedEvent(
            id=f"merger:{item.ticker}:n{item.item_id}",
            type="merger",
            company_id=item.ticker.lower(),
            ticker=item.ticker,
            title=headline,
            date=date,
            status="completed",
            description=attribution,
            tags=["merger", "acquisition"],
            data={},
            source="news",
            source_url=item.url,
        )

    outgoing, incoming = signals.extract_people(f"{item.title} {item.summary}")
    return ScrapedEvent(
        id=f"leadership:{item.ticker}:n{item.item_id}",
        type="leadership",
        company_id=item.ticker.lower(),
        ticker=item.ticker,
        title=headline,
        date=date,
        status="completed",
        description=attribution,
        tags=["leadership", "news", signal.role],
        data={
            "role": signal.role,
            "outgoingPerson": outgoing,
            "incomingPerson": incoming,
            "effectiveDate": date,
            "reason": attribution,
        },
        source="news",
        source_url=item.url,
    )
