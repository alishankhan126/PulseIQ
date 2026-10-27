from __future__ import annotations

import json
from datetime import timedelta

from pulseiq_scrape import config
from pulseiq_scrape.freshness import utcnow
from pulseiq_scrape.outbox import list_outbox, mark_imported, publish, read


def test_publish_writes_atomic_envelope(tmp_outbox):
    items = [{"ticker": "AAPL", "published_at": utcnow().isoformat()}]
    target = publish("events", items, job="sync_events")
    assert target.exists()
    assert target.name == "events.json"
    # no leftover tmp file
    tmps = list(config.OUTBOX_DIR.glob(".*.tmp"))
    assert tmps == []
    envelope = json.loads(target.read_text(encoding="utf-8"))
    assert envelope["schema"] == 1
    assert envelope["job"] == "sync_events"
    assert envelope["count"] == 1
    assert envelope["items"] == items
    assert "produced_at" in envelope


def test_publish_overwrites_previous(tmp_outbox):
    publish("news", [{"n": 1}], job="sync_news")
    publish("news", [{"n": 2}, {"n": 3}], job="sync_news")
    envelope = read("news")
    assert envelope is not None
    assert envelope["count"] == 2


def test_publish_stale_check_drops_old(tmp_outbox):
    now = utcnow()
    items = [
        {"ticker": "AAPL", "published_at": now.isoformat()},
        {"ticker": "TSLA", "published_at": (now - timedelta(hours=48)).isoformat()},
        {"ticker": "META", "published_at": None},  # missing → refused
    ]
    target = publish(
        "news",
        items,
        job="sync_news",
        stale_check=("published_at", timedelta(hours=24)),
    )
    envelope = json.loads(target.read_text(encoding="utf-8"))
    assert envelope["count"] == 1
    assert envelope["dropped_stale"] == 2
    assert envelope["items"][0]["ticker"] == "AAPL"


def test_read_missing_returns_none(tmp_outbox):
    assert read("nonexistent") is None


def test_list_outbox(tmp_outbox):
    publish("events", [{"x": 1}], job="sync_events")
    publish("news", [{"x": 1}, {"x": 2}], job="sync_news")
    listing = list_outbox()
    assert set(listing) == {"events", "news"}
    assert listing["news"]["count"] == 2


def test_mark_imported_moves_file(tmp_outbox):
    publish("events", [{"x": 1}], job="sync_events")
    moved = mark_imported("events")
    assert moved is not None
    assert moved.exists()
    assert not (config.OUTBOX_DIR / "events.json").exists()
    assert moved.parent == config.OUTBOX_IMPORTED_DIR


def test_mark_imported_missing_returns_none(tmp_outbox):
    assert mark_imported("nope") is None
