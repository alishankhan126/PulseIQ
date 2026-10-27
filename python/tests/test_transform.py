from __future__ import annotations

from pulseiq_scrape.transform import (
    nasdaq_dividends_to_events,
    nasdaq_earnings_to_events,
    nasdaq_ipos_to_events,
)


def test_earnings_transform_basic():
    rows = [
        {
            "symbol": "AAPL",
            "name": "Apple Inc.",
            "epsForecast": "$2.35",
            "time": "time-post-market",
            "noOfEsts": "42",
            "fiscalQuarterEnding": "Sep/2026",
            "lastYearEPS": "$2.18",
        }
    ]
    events = nasdaq_earnings_to_events(rows, "2026-11-05")
    assert len(events) == 1
    ev = events[0]
    assert ev.id == "earnings:AAPL:2026-11-05"
    assert ev.type == "earnings"
    assert ev.company_id == "aapl"  # lowercase mapping
    assert ev.ticker == "AAPL"
    assert ev.date == "2026-11-05"
    assert ev.status == "upcoming"
    assert ev.data["expectedEPS"] == 2.35  # "$2.35" -> 2.35
    assert ev.data["period"] == "Sep/2026"
    assert ev.data["timeOfDay"] == "post-market"  # time-post-market -> post-market
    assert ev.data["noOfEstimates"] == 42
    assert ev.data["lastYearEPS"] == 2.18
    assert ev.source == "nasdaq"
    assert "post-market" in ev.tags


def test_earnings_transform_skips_missing_symbol():
    rows = [{"name": "No Ticker Inc.", "epsForecast": "$1.00"}]
    assert nasdaq_earnings_to_events(rows, "2026-11-05") == []


def test_earnings_transform_handles_nulls():
    rows = [{"symbol": "NVDA", "name": None, "epsForecast": None, "time": None}]
    events = nasdaq_earnings_to_events(rows, "2026-11-06")
    ev = events[0]
    assert ev.data["expectedEPS"] is None
    assert ev.data["timeOfDay"] == "time-not-supplied"
    assert "NVDA Earnings" in ev.title  # no period -> no parens


def test_earnings_deterministic_id():
    rows = [{"symbol": "MSFT", "epsForecast": "$3.10"}]
    a = nasdaq_earnings_to_events(rows, "2026-11-07")[0]
    b = nasdaq_earnings_to_events(rows, "2026-11-07")[0]
    assert a.id == b.id


def test_dividend_transform_parses_us_dates():
    rows = [
        {
            "symbol": "MSFT",
            "companyName": "Microsoft Corp.",
            "dividend_Rate": 0.83,
            "indicated_Annual_Dividend": 3.32,
            "dividend_Ex_Date": "11/14/2026",
            "payment_Date": "12/10/2026",
            "record_Date": "11/15/2026",
        }
    ]
    events = nasdaq_dividends_to_events(rows, "2026-11-14")
    ev = events[0]
    assert ev.type == "dividend"
    assert ev.id == "dividend:MSFT:2026-11-14"
    assert ev.date == "2026-11-14"  # MM/DD/YYYY ex-date -> ISO
    assert ev.data["dividendRate"] == 0.83
    assert ev.data["payDate"] == "2026-12-10"
    assert ev.data["recordDate"] == "2026-11-15"
    assert ev.data["annualDividend"] == 3.32
    assert "$0.8300" in ev.description


def test_dividend_transform_falls_back_to_queried_date():
    rows = [{"symbol": "AAPL", "companyName": "Apple Inc.", "dividend_Rate": 0.25}]
    events = nasdaq_dividends_to_events(rows, "2026-11-07")
    assert events[0].date == "2026-11-07"  # no ex-date in row -> queried date
    assert events[0].id == "dividend:AAPL:2026-11-07"


def test_dividend_transform_skips_missing_symbol():
    rows = [{"companyName": "No Symbol Corp.", "dividend_Rate": 0.10}]
    assert nasdaq_dividends_to_events(rows, "2026-11-07") == []


def test_ipo_transform_upcoming_with_pricing_date():
    rows = [
        {
            "proposedTickerSymbol": "NEWCO",
            "companyName": "New Co Inc.",
            "proposedExchange": "NASDAQ Global Select",
            "proposedSharePrice": "16.00",
            "sharesOffered": "10,000,000",
            "expectedPricingDate": "11/12/2026",
        }
    ]
    events = nasdaq_ipos_to_events(rows)
    ev = events[0]
    assert ev.type == "ipo"
    assert ev.id == "ipo:NEWCO:2026-11-12"
    assert ev.date == "2026-11-12"
    assert ev.status == "upcoming"
    assert ev.data["exchange"] == "NASDAQ Global Select"
    assert ev.data["sharesOffered"] == 10000000


def test_ipo_transform_priced_row_is_completed():
    rows = [
        {
            "proposedTickerSymbol": "LYCA",
            "companyName": "Lycia Therapeutics, Inc.",
            "proposedExchange": "NASDAQ Global Select",
            "proposedSharePrice": "18.00",
            "sharesOffered": "17,640,000",
            "pricedDate": "10/23/2026",
        }
    ]
    events = nasdaq_ipos_to_events(rows)
    ev = events[0]
    assert ev.date == "2026-10-23"
    assert ev.status == "completed"  # priced -> completed


def test_ipo_transform_skips_rows_without_date():
    rows = [{"proposedTickerSymbol": "NODATE", "companyName": "No Date Corp."}]
    assert nasdaq_ipos_to_events(rows) == []


def test_ipo_transform_skips_rows_without_ticker():
    rows = [{"companyName": "No Ticker Corp.", "pricedDate": "11/01/2026"}]
    assert nasdaq_ipos_to_events(rows) == []
