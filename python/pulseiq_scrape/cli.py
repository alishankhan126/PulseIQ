"""CLI for the PulseIQ scraping pipeline.

Commands:
  list     - show registered jobs + effective config
  run      - run a single job now
  status   - last runs per job + pending outbox envelopes
  schedule - long-running APScheduler process (Phase 6)
"""

from __future__ import annotations

import argparse

from rich.console import Console
from rich.table import Table

from . import config
from .freshness import age_of
from .jobs import all_jobs, get_job
from .outbox import list_outbox
from .runner import run_job
from .store import Store

console = Console()


def _humanize_cadence(seconds: int) -> str:
    if seconds < 60:
        return f"{seconds}s"
    if seconds < 3600:
        return f"{seconds // 60}m"
    if seconds < 86400:
        return f"{seconds // 3600}h"
    return f"{seconds // 86400}d"


def _format_age(seconds: float) -> str:
    if seconds < 60:
        return f"{int(seconds)}s ago"
    if seconds < 3600:
        return f"{int(seconds // 60)}m ago"
    if seconds < 86400:
        return f"{int(seconds // 3600)}h ago"
    return f"{int(seconds // 86400)}d ago"


def _cmd_list() -> int:
    console.print("[bold]PulseIQ data pipeline[/bold]\n")

    jobs = all_jobs()
    if jobs:
        table = Table(title="Jobs")
        table.add_column("Job", style="cyan")
        table.add_column("Cadence")
        table.add_column("Description")
        for spec in jobs:
            table.add_row(spec.name, _humanize_cadence(spec.cadence_sec), spec.description)
        console.print(table)
    else:
        console.print("[dim]No jobs registered yet (Phase 2+ adds sources).[/dim]")

    console.print("\n[bold]Freshness (hard rules)[/bold]")
    console.print(f"  news max age:      {config.NEWS_MAX_AGE_HOURS}h")
    console.print(f"  event news max age: {config.EVENT_NEWS_MAX_AGE_DAYS}d")

    console.print("\n[bold]Politeness[/bold]")
    console.print(f"  request delay:  {config.REQUEST_DELAY_SEC}s")
    console.print(f"  timeout:        {config.REQUEST_TIMEOUT_SEC}s")
    console.print(f"  max retries:    {config.MAX_RETRIES}")

    console.print(
        f"\n[bold]Universe[/bold]  {len(config.UNIVERSE)} tickers, "
        f"{len(config.INDICES)} indices"
    )
    console.print(f"  {', '.join(config.UNIVERSE)}")
    console.print(f"  {', '.join(config.INDICES)}")
    return 0


def _cmd_run(job_name: str) -> int:
    try:
        get_job(job_name)
    except KeyError as exc:
        console.print(f"[red]{exc.args[0]}[/red]")
        return 1
    result = run_job(job_name)
    color = "green" if result["status"] == "ok" else "red"
    console.print(f"[{color}]{result['status']}[/{color}] {job_name}: "
                  f"{result['rows']} rows written")
    if result["message"]:
        console.print(f"  {result['message']}")
    if result["error"]:
        console.print(f"  [red]{result['error']}[/red]")
    return 0 if result["status"] == "ok" else 1


def _cmd_status() -> int:
    config.ensure_dirs()

    store = Store()
    try:
        last_runs = {row["job"]: row for row in store.last_runs()}
    finally:
        store.close()

    if last_runs:
        table = Table(title="Last runs")
        table.add_column("Job", style="cyan")
        table.add_column("Status")
        table.add_column("Started")
        table.add_column("Rows")
        table.add_column("State")
        for spec in all_jobs():
            row = last_runs.get(spec.name)
            if row is None:
                table.add_row(spec.name, "-", "-", "-", "[yellow]never ran[/yellow]")
                continue
            age = age_of(row["started_at"])
            state = "[green]ok[/green]" if row["status"] == "ok" else "[red]error[/red]"
            if age is not None and age.total_seconds() > 2 * spec.cadence_sec:
                state = f"{state} [yellow](stale)[/yellow]"
            table.add_row(
                spec.name,
                row["status"],
                _format_age(age.total_seconds()) if age else "-",
                str(row["rows_written"]),
                state,
            )
        console.print(table)
    else:
        console.print("[dim]No job runs recorded yet.[/dim]")

    outbox = list_outbox()
    if outbox:
        otable = Table(title="Pending outbox")
        otable.add_column("Envelope", style="cyan")
        otable.add_column("Produced")
        otable.add_column("Count")
        for name, info in outbox.items():
            age = age_of(info.get("produced_at"))
            otable.add_row(
                name,
                _format_age(age.total_seconds()) if age else str(info.get("produced_at")),
                str(info.get("count")),
            )
        console.print(otable)
    else:
        console.print("[dim]Outbox empty.[/dim]")
    return 0


def _cmd_schedule() -> int:
    try:
        from .scheduler import run_scheduler
    except ImportError as exc:  # apscheduler (or tz data) missing
        console.print(f"[red]Scheduler unavailable: {exc}[/red]")
        console.print("[dim]pip install -r requirements.txt[/dim]")
        return 2
    return run_scheduler()


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="run.py", description="PulseIQ data pipeline")
    sub = parser.add_subparsers(dest="command", required=True)

    sub.add_parser("list", help="show jobs + effective config")

    run_parser = sub.add_parser("run", help="run a single job now")
    run_parser.add_argument("job", help="job name (see `run.py list`)")

    sub.add_parser("status", help="last runs + pending outbox envelopes")
    sub.add_parser("schedule", help="long-running scheduler (cadences from config.CADENCE)")

    args = parser.parse_args(argv)
    if args.command == "list":
        return _cmd_list()
    if args.command == "run":
        return _cmd_run(args.job)
    if args.command == "status":
        return _cmd_status()
    if args.command == "schedule":
        return _cmd_schedule()
    parser.error(f"unknown command {args.command!r}")
    return 1


__all__ = ["main", "console"]
