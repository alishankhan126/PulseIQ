"""Central configuration: paths, universe, freshness windows, cadences, politeness.

All tunables are overridable via python/.env (see .env.example).
Freshness windows are HARD RULES enforced at ingest (jobs) and again at
handoff (outbox publish + backend importer).
"""

from __future__ import annotations

import os
from pathlib import Path

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[1]  # fyp/python
FYP_ROOT = ROOT.parent  # fyp
BACKEND_ROOT = FYP_ROOT / "backend"

load_dotenv(ROOT / ".env")


def _env_int(key: str, default: int) -> int:
    raw = os.getenv(key)
    if raw is None or not raw.strip():
        return default
    try:
        return int(raw)
    except ValueError:
        return default


def _env_float(key: str, default: float) -> float:
    raw = os.getenv(key)
    if raw is None or not raw.strip():
        return default
    try:
        return float(raw)
    except ValueError:
        return default


# ---------------------------------------------------------------------------
# Paths (all runtime data lives under python/data + python/logs)
# ---------------------------------------------------------------------------
DATA_DIR = ROOT / "data"
OUTBOX_DIR = DATA_DIR / "outbox"
OUTBOX_IMPORTED_DIR = OUTBOX_DIR / "imported"
ARCHIVE_DIR = DATA_DIR / "archive"
RAW_CACHE_DIR = DATA_DIR / "raw"
LOGS_DIR = ROOT / "logs"
STORE_DB_PATH = DATA_DIR / "scraper.db"
BACKEND_DB_PATH = BACKEND_ROOT / "data" / "pulseiq.db"

ALL_DIRS = (
    DATA_DIR,
    OUTBOX_DIR,
    OUTBOX_IMPORTED_DIR,
    ARCHIVE_DIR,
    RAW_CACHE_DIR,
    LOGS_DIR,
)


def ensure_dirs() -> None:
    for directory in ALL_DIRS:
        directory.mkdir(parents=True, exist_ok=True)


# ---------------------------------------------------------------------------
# Universe (mirrors backend/src/db/seed.ts companies + indices)
# ---------------------------------------------------------------------------
UNIVERSE: list[str] = [
    "AAPL",
    "TSLA",
    "META",
    "MSFT",
    "NVDA",
    "AMZN",
    "RDDT",
    "ARM",
    "BA",
    "SBUX",
    "INTC",
    "GOOG",
    "SHEIN",
]

INDICES: list[str] = ["^GSPC", "^IXIC", "^DJI", "^RUT", "^VIX"]

# ---------------------------------------------------------------------------
# Freshness — HARD RULES. Nothing older than these windows is ingested or
# published to the backend (the backend importer re-checks as a safety net).
# ---------------------------------------------------------------------------
NEWS_MAX_AGE_HOURS = _env_int("NEWS_MAX_AGE_HOURS", 24)
EVENT_NEWS_MAX_AGE_DAYS = _env_int("EVENT_NEWS_MAX_AGE_DAYS", 3)

# ---------------------------------------------------------------------------
# Job cadences (seconds) — consumed by the job registry + scheduler
# ---------------------------------------------------------------------------
CADENCE: dict[str, int] = {
    "sync_events": 6 * 3600,
    "sync_leadership": 4 * 3600,
    "sync_news": 15 * 60,
    "sync_prices": 60 * 60,
    "sync_profiles": 7 * 24 * 3600,
    "score_sentiment": 15 * 60,
}

# ---------------------------------------------------------------------------
# Politeness — be a good citizen toward upstream sites
# ---------------------------------------------------------------------------
REQUEST_DELAY_SEC = _env_float("REQUEST_DELAY_SEC", 1.0)
REQUEST_TIMEOUT_SEC = _env_int("REQUEST_TIMEOUT_SEC", 15)
MAX_RETRIES = _env_int("MAX_RETRIES", 3)
RETRY_BACKOFF_SEC = _env_float("RETRY_BACKOFF_SEC", 1.0)
RAW_CACHE_TTL_SEC = _env_int("RAW_CACHE_TTL_SEC", 3600)

# Nasdaq (and similar CDNs) silently drop non-browser UAs with a connection
# timeout instead of a 403, so the default is a standard browser UA.
# SEC EDGAR gets the identified SEC_USER_AGENT instead (fair-access policy).
USER_AGENT = os.getenv(
    "USER_AGENT",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
)
# SEC fair-access policy wants a descriptive UA with contact info — set a real
# contact address in .env before running sync_leadership against EDGAR.
SEC_USER_AGENT = os.getenv(
    "SEC_USER_AGENT",
    "PulseIQ FYP Student pulseiq.student@example.com",
)

# ---------------------------------------------------------------------------
# Feed limits + timezone
# ---------------------------------------------------------------------------
MAX_NEWS_PER_TICKER = _env_int("MAX_NEWS_PER_TICKER", 20)
EVENTS_LOOKAHEAD_BUSINESS_DAYS = _env_int("EVENTS_LOOKAHEAD_BUSINESS_DAYS", 7)
# Synthetic ticker tag for market-wide headlines (MarketWatch/CNBC top stories).
MARKET_TICKER = "MARKET"
# Local dedupe-journal retention (days). Publishing is bounded by the 24h
# freshness rule; the journal just remembers what has already been seen.
NEWS_JOURNAL_RETENTION_DAYS = _env_int("NEWS_JOURNAL_RETENTION_DAYS", 30)
# Daily-bar look-ahead for sync_prices (Yahoo chart range: 5d | 1mo | 3mo).
PRICES_RANGE = os.getenv("PRICES_RANGE", "1mo")
# sync_leadership EDGAR sweep: how far back to pull 8-K item 5.02 filings.
# Filings are dated facts (like calendar events), so the window is generous;
# the news-signal path stays bounded by EVENT_NEWS_MAX_AGE_DAYS.
LEADERSHIP_FILING_LOOKBACK_DAYS = _env_int("LEADERSHIP_FILING_LOOKBACK_DAYS", 365)
TIMEZONE = "Asia/Karachi"


def summary() -> dict[str, object]:
    """Effective configuration snapshot for `run.py list`."""
    return {
        "root": str(ROOT),
        "backend_db": str(BACKEND_DB_PATH),
        "universe": list(UNIVERSE),
        "indices": list(INDICES),
        "news_max_age_hours": NEWS_MAX_AGE_HOURS,
        "event_news_max_age_days": EVENT_NEWS_MAX_AGE_DAYS,
        "cadence": dict(CADENCE),
        "request_delay_sec": REQUEST_DELAY_SEC,
        "request_timeout_sec": REQUEST_TIMEOUT_SEC,
        "max_retries": MAX_RETRIES,
        "max_news_per_ticker": MAX_NEWS_PER_TICKER,
        "prices_range": PRICES_RANGE,
        "events_lookahead_business_days": EVENTS_LOOKAHEAD_BUSINESS_DAYS,
        "leadership_filing_lookback_days": LEADERSHIP_FILING_LOOKBACK_DAYS,
        "timezone": TIMEZONE,
    }
