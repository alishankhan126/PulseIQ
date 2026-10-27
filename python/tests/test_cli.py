from __future__ import annotations

import pytest

from pulseiq_scrape.cli import main


def test_list_exits_zero(capsys):
    assert main(["list"]) == 0
    out = capsys.readouterr().out
    assert "Freshness" in out
    assert "AAPL" in out


def test_run_unknown_job(capsys):
    assert main(["run", "no_such_job"]) == 1
    out = capsys.readouterr().out
    assert "unknown job" in out


def test_run_registered_job(register_jobs, tmp_outbox, capsys):
    register_jobs("test_cli_ok", lambda: {"rows": 5, "message": "done"})
    assert main(["run", "test_cli_ok"]) == 0
    out = capsys.readouterr().out
    assert "ok" in out
    assert "5 rows" in out


def test_run_failing_job(register_jobs, tmp_outbox, capsys):
    def boom():
        raise ValueError("bad")

    register_jobs("test_cli_boom", boom)
    assert main(["run", "test_cli_boom"]) == 1
    out = capsys.readouterr().out
    assert "bad" in out


def test_status_runs(register_jobs, tmp_outbox, capsys):
    register_jobs("test_cli_status", lambda: {"rows": 1})
    main(["run", "test_cli_status"])
    capsys.readouterr()  # drain
    assert main(["status"]) == 0
    out = capsys.readouterr().out
    assert "test_cli_status" in out
    assert "ok" in out


def test_schedule_invokes_scheduler(monkeypatch, capsys):
    import pulseiq_scrape.scheduler as scheduler_mod

    called: list[bool] = []

    def fake_run_scheduler() -> int:
        called.append(True)
        return 0

    monkeypatch.setattr(scheduler_mod, "run_scheduler", fake_run_scheduler)
    assert main(["schedule"]) == 0
    assert called  # the command reached the scheduler (no more Phase 6 stub)


def test_no_command_errors():
    with pytest.raises(SystemExit):
        main([])
