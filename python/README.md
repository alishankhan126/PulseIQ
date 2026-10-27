# PulseIQ Python Data Pipeline

Fresh-news / events / prices / leadership-change scrapers for the PulseIQ app.
Runs alongside `backend/` and `PulseIQ-Client/` at `fyp/python/`.

## How data reaches the app

```
python jobs  ──►  python/data/outbox/*.json  ──►  backend importer  ──►  backend/data/pulseiq.db
                                                              (sql.js, the only DB writer)
```

Python **never** writes `pulseiq.db` directly. The backend uses sql.js (in-memory
with whole-file `saveDb()`), so direct DB writes from Python would be clobbered.
Jobs publish atomic JSON envelopes to `data/outbox/`; `backend/src/services/
importer.ts` polls every 60s, imports via the backend's own `execute()`, and
moves finished envelopes to `outbox/imported/`.

## Quickstart

```powershell
cd fyp\python
python -m venv .venv
.\.venv\Scripts\Activate.ps1        # PowerShell
pip install -r requirements.txt

python run.py list                  # show jobs + effective config
python run.py run <job>             # run one job now
python run.py status                # last runs per job + pending outbox
python run.py schedule              # long-running scheduler (APScheduler, tz Asia/Karachi)
```

## Freshness policy (hard rules)

| Data          | Max age        | Configured by              |
|---------------|----------------|----------------------------|
| News headlines| 24 hours       | `NEWS_MAX_AGE_HOURS`       |
| Event news    | 3 days         | `EVENT_NEWS_MAX_AGE_DAYS`  |

Items outside these windows are dropped at job ingest **and** re-checked in the
outbox publish step as a safety net. Timestamps are stored everywhere; hash
dedupe (`news_hash(url, title)`) prevents duplicates across polls.

## Job cadences

Declared in `pulseiq_scrape/config.py` (`CADENCE`), consumed by the registry
and scheduler:

| Job                | Cadence         |
|--------------------|-----------------|
| `sync_events`      | every 6 hours   |
| `sync_leadership`  | every 4 hours   |
| `sync_news`        | every 15 min    |
| `sync_prices`      | hourly          |
| `sync_profiles`    | weekly          |

## Storage (local, for dedupe + run history)

`data/scraper.db` (SQLite, WAL) tracks ingested news items and price bars so
repeated runs are idempotent, plus a `job_runs` table for `run.py status`.

## Layout

```
python/
├── pulseiq_scrape/
│   ├── config.py       # paths, universe, freshness windows, cadences, politeness
│   ├── freshness.py    # parse_dt / is_fresh / drop_stale
│   ├── models.py       # NewsItem / PriceBar / ScrapedEvent
│   ├── http.py         # PoliteHttp: retries, backoff, per-host throttle, raw cache
│   ├── signals.py      # headline classifier (leadership / M&A keywords)
│   ├── store.py        # local SQLite dedupe + job_runs
│   ├── outbox.py       # atomic JSON handoff to the backend
│   ├── jobs/           # job registry (@job) + sync_events / sync_news / sync_prices / sync_leadership
│   ├── sources/        # Nasdaq calendars, RSS feeds, Yahoo v8 charts, SEC EDGAR
│   ├── runner.py       # run a job + record the run
│   ├── scheduler.py    # APScheduler loop (cadences, startup stagger, health)
│   ├── cli.py          # argparse + rich output
│   └── log.py          # rotating file log in logs/scraper.log
├── tests/              # pytest suite
├── run.py              # CLI entry point
├── requirements.txt
├── ruff.toml
└── .env.example
```

## Tooling

- Lint: `ruff check .` (config in `ruff.toml`)
- Tests: `pytest` (uses `httpx.MockTransport` — no real network calls in tests)
- Both must pass before each phase is considered done.

## Politeness

- Per-host request throttle (`REQUEST_DELAY_SEC`, default 1s)
- Exponential backoff on 429/5xx/transport errors (max `MAX_RETRIES`)
- Raw-response caching for heavy pages (`RAW_CACHE_TTL_SEC`)
- Descriptive `User-Agent`; **set a real contact address in `.env` before
  hitting SEC EDGAR** (their fair-access policy requires one).

## Phase status

- [x] Phase 1 — scaffold (this folder)
- [x] Phase 2 — fresh events (Nasdaq calendars → outbox → backend importer → live API, verified 2026-10-26)
- [x] Phase 3 — fresh news (Yahoo per-ticker RSS + MarketWatch/CNBC + Google News fallback → outbox/news.json → backend `news_items` → merged `/api/news`, verified 2026-10-27)
- [x] Phase 4 — prices (Yahoo v8 chart daily bars → outbox/prices.json → backend `price_bars` → merged `/api/market/history/:ticker`, verified 2026-10-27; yfinance rejected — v7/v10 quote endpoints 401 without a crumb)
- [x] Phase 5 — leadership / mergers (SEC EDGAR 8-K item 5.02 + headline signals → outbox/leadership.json → backend events upsert → `/api/events?type=leadership`, verified 2026-10-27)
- [x] Phase 6 — APScheduler long-running process + docs (verified 2026-10-27: staggered startup, live 15-min re-fire, rotating-file logs, health staleness warnings, clean Ctrl+C)
