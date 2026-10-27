"""Long-running scheduler: runs every registered job on its config.CADENCE.

``python run.py schedule`` starts an APScheduler background scheduler with one
interval trigger per job (cadence + timezone from config), wrapping
``runner.run_job`` so every execution lands in ``job_runs`` exactly like
``run.py run`` does. Job outcomes go to the rotating file log
(``logs/scraper.log``) at INFO/WARNING; the console only shows
scheduler-level lines (start / stop / staleness).

Startup: each job is scheduled to fire once immediately, staggered
(``STARTUP_STAGGER_SEC`` apart), so a freshly started process produces data
within a minute without bursting every host at t=0. After that the interval
trigger paces the cadence; a delayed tick still runs (``misfire_grace_time``
= one full cadence — running late beats skipping a 6h sweep).

Health: a periodic check logs a warning when a job's last run is missing,
failed, or older than ``STALE_MULTIPLIER`` x its cadence (same rule as
``run.py status``) — a silently failing job becomes visible without tailing
anything.

Shutdown: Ctrl+C stops cleanly (waits for in-flight jobs; a second Ctrl+C
forces an immediate stop).
"""

from __future__ import annotations

import logging
import threading
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.interval import IntervalTrigger

from . import config
from .freshness import age_of
from .jobs import all_jobs
from .log import setup_logging
from .runner import run_job
from .store import Store

logger = logging.getLogger(__name__)

STARTUP_STAGGER_SEC = 10
HEALTH_CHECK_SEC = 300
STALE_MULTIPLIER = 2  # same staleness rule as `run.py status`


def _humanize(seconds: float) -> str:
    if seconds < 60:
        return f"{int(seconds)}s"
    if seconds < 3600:
        return f"{int(seconds // 60)}m"
    if seconds < 86400:
        return f"{int(seconds // 3600)}h"
    return f"{int(seconds // 86400)}d"


def build_scheduler() -> BackgroundScheduler:
    """Build (but do not start) the scheduler: one interval job per job.

    Not started on purpose — tests can inspect triggers/timezone/next runs
    without spawning threads.
    """
    tz = ZoneInfo(config.TIMEZONE)
    scheduler = BackgroundScheduler(timezone=tz)
    now = datetime.now(tz)

    for index, spec in enumerate(all_jobs()):
        scheduler.add_job(
            _execute,
            trigger=IntervalTrigger(seconds=spec.cadence_sec, timezone=tz),
            args=[spec.name],
            id=spec.name,
            name=spec.name,
            max_instances=1,  # never overlap a slow job with itself
            coalesce=True,  # burst of missed ticks -> one run
            misfire_grace_time=spec.cadence_sec,
            replace_existing=True,
            next_run_time=now + timedelta(seconds=index * STARTUP_STAGGER_SEC),
        )

    scheduler.add_job(
        _health_check,
        trigger="interval",
        seconds=HEALTH_CHECK_SEC,
        id="_health",
        name="health check",
        coalesce=True,
        misfire_grace_time=HEALTH_CHECK_SEC,
    )
    return scheduler


def _execute(name: str) -> None:
    logger.info("running %s", name)
    result = run_job(name)
    if result["status"] == "ok":
        detail = f" ({result['message']})" if result["message"] else ""
        logger.info("%s done: %s rows%s", name, result["rows"], detail)
    else:
        logger.error("%s failed: %s", name, result["error"])


def _health_check() -> None:
    for warning in stale_warnings():
        logger.warning("health: %s", warning)


def stale_warnings(
    store: Store | None = None, *, now: datetime | None = None
) -> list[str]:
    """Human-readable health warnings for every registered job.

    - never ran (nothing in job_runs)
    - last run failed (job_runs.status == 'error')
    - stale: last run older than ``STALE_MULTIPLIER`` x cadence
    """
    own = store is None
    if own:
        store = Store()
    try:
        last = {row["job"]: row for row in store.last_runs()}
    finally:
        if own:
            store.close()

    warnings: list[str] = []
    for spec in all_jobs():
        row = last.get(spec.name)
        if row is None:
            warnings.append(f"{spec.name}: never ran")
            continue
        if row["status"] == "error":
            warnings.append(f"{spec.name}: last run failed - {row['error'] or 'unknown'}")
        age = age_of(row["started_at"], now=now)
        if age is not None and age.total_seconds() > STALE_MULTIPLIER * spec.cadence_sec:
            warnings.append(
                f"{spec.name}: stale (last run {_humanize(age.total_seconds())} ago, "
                f"> {STALE_MULTIPLIER}x cadence)"
            )
    return warnings


def run_scheduler() -> int:
    """Blocking scheduler loop for the CLI. Returns 0 on clean shutdown."""
    setup_logging()
    config.ensure_dirs()
    scheduler = build_scheduler()
    scheduler.start()

    from .cli import console  # lazy: cli wires this command and owns the console

    specs = all_jobs()
    console.print(
        f"[bold]Scheduler started[/bold] - {len(specs)} jobs, "
        f"tz {config.TIMEZONE}, health check every {HEALTH_CHECK_SEC // 60}m"
    )
    for index, spec in enumerate(specs):
        first_run = STARTUP_STAGGER_SEC * index
        console.print(
            f"  [cyan]{spec.name}[/cyan] every {_humanize(spec.cadence_sec)}"
            f" (first run in {first_run}s)"
        )
    console.print("[dim]Logs: python/logs/scraper.log - Ctrl+C to stop[/dim]")

    try:
        threading.Event().wait()  # block until interrupted
    except KeyboardInterrupt:
        console.print("\nStopping scheduler (waiting for in-flight jobs; Ctrl+C to force)...")
        try:
            scheduler.shutdown(wait=True)
        except KeyboardInterrupt:
            scheduler.shutdown(wait=False)
        console.print("[green]Scheduler stopped.[/green]")
    return 0


__all__ = [
    "STARTUP_STAGGER_SEC",
    "HEALTH_CHECK_SEC",
    "STALE_MULTIPLIER",
    "build_scheduler",
    "stale_warnings",
    "run_scheduler",
]
