from __future__ import annotations

import pytest

from pulseiq_scrape.runner import run_job
from pulseiq_scrape.store import Store


@pytest.fixture()
def ok_job(register_jobs, tmp_path):
    register_jobs("test_ok", lambda: {"rows": 2, "message": "fine"})
    return Store(tmp_path / "scraper.db")


@pytest.fixture()
def failing_job(register_jobs, tmp_path):
    def boom():
        raise RuntimeError("kaput")

    register_jobs("test_boom", boom)
    return Store(tmp_path / "scraper.db")


def test_run_job_ok(ok_job):
    result = run_job("test_ok", store=ok_job)
    try:
        assert result["status"] == "ok"
        assert result["rows"] == 2
        assert result["message"] == "fine"
        assert result["error"] is None
        runs = ok_job.last_runs()
        assert runs[0]["job"] == "test_ok"
        assert runs[0]["status"] == "ok"
        assert runs[0]["rows_written"] == 2
    finally:
        ok_job.close()


def test_run_job_records_failure(failing_job):
    result = run_job("test_boom", store=failing_job)
    try:
        assert result["status"] == "error"
        assert result["rows"] == 0
        assert "kaput" in (result["error"] or "")
        runs = failing_job.last_runs()
        assert runs[0]["status"] == "error"
        assert "kaput" in (runs[0]["error"] or "")
    finally:
        failing_job.close()


def test_run_job_none_result(register_jobs, tmp_path):
    register_jobs("test_none", lambda: None)
    store = Store(tmp_path / "scraper.db")
    try:
        result = run_job("test_none", store=store)
        assert result["status"] == "ok"
        assert result["rows"] == 0
    finally:
        store.close()


def test_run_job_unknown_raises():
    with pytest.raises(KeyError, match="unknown job"):
        run_job("test_does_not_exist")
