from __future__ import annotations

from datetime import timedelta

from pulseiq_scrape import config
from pulseiq_scrape.freshness import utcnow
from pulseiq_scrape.jobs import all_jobs
from pulseiq_scrape.scheduler import (
    HEALTH_CHECK_SEC,
    STALE_MULTIPLIER,
    build_scheduler,
    stale_warnings,
)
from pulseiq_scrape.store import Store


def test_build_scheduler_one_job_per_registered_job():
    specs = all_jobs()
    assert specs  # registry is never empty (sync_* jobs register on import)

    scheduler = build_scheduler()
    ids = {job.id for job in scheduler.get_jobs()}

    for spec in specs:
        job = scheduler.get_job(spec.name)
        assert job is not None
        assert job.trigger.interval == timedelta(seconds=config.CADENCE[spec.name])
        assert str(job.trigger.timezone) == config.TIMEZONE
        # startup: first run scheduled (staggered, not deferred a full cadence)
        assert job.next_run_time is not None

    # staggered starts -> distinct first-run times
    next_runs = [scheduler.get_job(spec.name).next_run_time for spec in specs]
    assert len(set(next_runs)) == len(next_runs)

    assert "_health" in ids
    assert scheduler.get_job("_health").trigger.interval == timedelta(seconds=HEALTH_CHECK_SEC)
    # not started -> no background threads to shut down


def test_stale_warnings_never_ran(tmp_path):
    store = Store(tmp_path / "s.db")
    try:
        warnings = stale_warnings(store)
    finally:
        store.close()

    names = {spec.name for spec in all_jobs()}
    assert len(warnings) == len(names)
    assert all("never ran" in warning for warning in warnings)


def test_stale_warnings_fresh_ok_run_is_quiet(tmp_path):
    store = Store(tmp_path / "s.db")
    try:
        now = utcnow().isoformat()
        for spec in all_jobs():
            store.record_run(spec.name, now, now, "ok", rows_written=1)
        warnings = stale_warnings(store, now=utcnow())
    finally:
        store.close()

    assert warnings == []


def test_stale_warnings_flags_old_run(tmp_path):
    store = Store(tmp_path / "s.db")
    try:
        name = "sync_prices"
        cadence = config.CADENCE[name]
        old = (utcnow() - timedelta(seconds=(STALE_MULTIPLIER + 1) * cadence)).isoformat()
        store.record_run(name, old, old, "ok", rows_written=1)
        warnings = stale_warnings(store, now=utcnow())
    finally:
        store.close()

    matching = [w for w in warnings if w.startswith(name)]
    assert len(matching) == 1
    assert "stale" in matching[0]


def test_stale_warnings_flags_failed_run(tmp_path):
    store = Store(tmp_path / "s.db")
    try:
        name = "sync_news"
        now = utcnow().isoformat()
        store.record_run(name, now, now, "error", error="ValueError: boom")
        warnings = stale_warnings(store, now=utcnow())
    finally:
        store.close()

    matching = [w for w in warnings if w.startswith(name)]
    assert len(matching) == 1  # recent -> not stale, but failed
    assert "failed" in matching[0]
    assert "boom" in matching[0]


class _FakeScheduler:
    """Stands in for BackgroundScheduler: records start/shutdown calls."""

    def __init__(self, *, interrupt_first_shutdown: bool = False) -> None:
        self.started = False
        self.shutdowns: list[bool] = []
        self._interrupt = interrupt_first_shutdown

    def start(self) -> None:
        self.started = True

    def shutdown(self, wait: bool = True) -> None:
        self.shutdowns.append(wait)
        if self._interrupt and wait:
            self._interrupt = False
            raise KeyboardInterrupt


def _patch_loop(monkeypatch, fake: _FakeScheduler) -> None:
    """Patch build_scheduler + the blocking wait so run_scheduler returns."""
    import pulseiq_scrape.scheduler as sched_mod

    class _Events:
        @staticmethod
        def wait(*args, **kwargs):
            raise KeyboardInterrupt

    class _Threading:
        Event = _Events

    monkeypatch.setattr(sched_mod, "build_scheduler", lambda: fake)
    monkeypatch.setattr(sched_mod, "threading", _Threading)


def test_run_scheduler_clean_shutdown(monkeypatch, tmp_outbox, capsys):
    fake = _FakeScheduler()
    _patch_loop(monkeypatch, fake)

    from pulseiq_scrape.scheduler import run_scheduler

    assert run_scheduler() == 0
    out = capsys.readouterr().out
    assert fake.started
    assert fake.shutdowns == [True]  # waited for in-flight jobs
    assert "Scheduler stopped" in out


def test_run_scheduler_forced_shutdown_on_second_ctrl_c(monkeypatch, tmp_outbox, capsys):
    fake = _FakeScheduler(interrupt_first_shutdown=True)
    _patch_loop(monkeypatch, fake)

    from pulseiq_scrape.scheduler import run_scheduler

    assert run_scheduler() == 0
    assert fake.started
    assert fake.shutdowns == [True, False]  # wait=True interrupted -> wait=False
