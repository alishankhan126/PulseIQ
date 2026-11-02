"""Shared fixtures."""

from __future__ import annotations

from collections.abc import Callable, Iterator

import pytest

from pulseiq_scrape import config
from pulseiq_scrape.jobs import REGISTRY, JobSpec


@pytest.fixture(autouse=True)
def tmp_raw_cache(tmp_path, monkeypatch) -> Iterator[None]:
    """Keep PoliteHttp's default cache dir (config.RAW_CACHE_DIR) inside the
    test's tmp dir — no writes to the real python/data/raw, no cross-test
    cache contamination between mock payloads."""
    monkeypatch.setattr(config, "RAW_CACHE_DIR", tmp_path / "raw")
    monkeypatch.setattr(config, "SEC_USER_AGENT", "PulseIQ automated tests qa@pulseiq.org")
    yield


@pytest.fixture()
def tmp_outbox(tmp_path, monkeypatch) -> Iterator[None]:
    """Redirect all outbox paths to a temp dir."""
    monkeypatch.setattr(config, "OUTBOX_DIR", tmp_path / "outbox")
    monkeypatch.setattr(config, "OUTBOX_IMPORTED_DIR", tmp_path / "outbox" / "imported")
    monkeypatch.setattr(config, "DATA_DIR", tmp_path / "data")
    monkeypatch.setattr(config, "ARCHIVE_DIR", tmp_path / "data" / "archive")
    monkeypatch.setattr(config, "RAW_CACHE_DIR", tmp_path / "data" / "raw")
    monkeypatch.setattr(config, "LOGS_DIR", tmp_path / "logs")
    monkeypatch.setattr(config, "STORE_DB_PATH", tmp_path / "data" / "scraper.db")
    monkeypatch.setattr(
        config,
        "ALL_DIRS",
        (
            tmp_path / "data",
            tmp_path / "outbox",
            tmp_path / "outbox" / "imported",
            tmp_path / "data" / "archive",
            tmp_path / "data" / "raw",
            tmp_path / "logs",
        ),
    )
    yield


@pytest.fixture()
def register_jobs(monkeypatch) -> Iterator[Callable[[str, Callable[[], object]], None]]:
    """Helper to register throwaway jobs in the global registry."""

    def _register(name: str, func: Callable[[], object]) -> None:
        monkeypatch.setitem(config.CADENCE, name, 60)
        monkeypatch.setitem(
            REGISTRY, name, JobSpec(name=name, description="test job", cadence_sec=60, func=func)
        )

    yield _register
    # REGISTRY cleaned by monkeypatch.setitem undo; also clear any leftovers
    for key in list(REGISTRY):
        if key.startswith("test_"):
            REGISTRY.pop(key, None)
