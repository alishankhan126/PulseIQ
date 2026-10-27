"""Job runner: execute a registered job, record the run, normalize the result."""

from __future__ import annotations

from typing import Any

from .jobs import get_job
from .models import iso
from .store import Store


def run_job(name: str, *, store: Store | None = None) -> dict[str, Any]:
    """Run a job by name and return a result dict.

    Never raises for job errors — failures are recorded and returned with
    ``status == "error"``. Unknown job names raise ``KeyError`` (caller's job
    to surface as a usage error).
    """
    spec = get_job(name)
    own_store = store is None
    if own_store:
        store = Store()
    started = iso()
    status = "ok"
    error: str | None = None
    rows = 0
    message = ""
    try:
        raw = spec.func()
        if isinstance(raw, dict):
            rows = int(raw.get("rows", 0))
            message = str(raw.get("message", ""))
    except Exception as exc:  # noqa: BLE001 — record any job failure, do not crash the caller
        status = "error"
        error = f"{type(exc).__name__}: {exc}"
    finally:
        finished = iso()
        assert store is not None  # for type-checkers
        store.record_run(name, started, finished, status, rows_written=rows, error=error)
        if own_store:
            store.close()
    return {
        "job": name,
        "status": status,
        "started_at": started,
        "finished_at": finished,
        "rows": rows,
        "message": message,
        "error": error,
    }
