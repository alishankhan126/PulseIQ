"""Atomic JSON outbox: the only channel between this pipeline and the backend.

The backend runs sql.js (in-memory, whole-file rewrite on saveDb). Direct DB
writes from Python would be clobbered or invisible, so jobs publish atomic
JSON envelopes here and backend/src/services/importer.ts picks them up.
"""

from __future__ import annotations

import json
import os
from collections.abc import Iterable
from datetime import timedelta
from pathlib import Path
from typing import Any

from . import config
from .freshness import drop_stale, utcnow

SCHEMA_VERSION = 1


def publish(
    name: str,
    items: Iterable[dict[str, Any]],
    *,
    job: str,
    stale_check: tuple[str, timedelta] | None = None,
    extra: dict[str, Any] | None = None,
) -> Path:
    """Write an atomic JSON envelope to outbox/{name}.json.

    ``stale_check`` is a safety net: a (timestamp_key, max_age) pair that
    re-filters items before publishing, dropping anything too old.
    """
    config.ensure_dirs()
    item_list = list(items)
    dropped_stale = 0
    if stale_check is not None:
        key, max_age = stale_check
        item_list, dropped_stale = drop_stale(item_list, key, max_age)

    envelope: dict[str, Any] = {
        "schema": SCHEMA_VERSION,
        "job": job,
        "produced_at": utcnow().isoformat(),
        "count": len(item_list),
        "dropped_stale": dropped_stale,
        "items": item_list,
    }
    if extra:
        envelope.update(extra)

    target = config.OUTBOX_DIR / f"{name}.json"
    tmp = config.OUTBOX_DIR / f".{name}.json.tmp"
    tmp.write_text(json.dumps(envelope, ensure_ascii=False, indent=2), encoding="utf-8")
    os.replace(tmp, target)  # atomic on same volume (Windows MoveFileEx REPLACE)
    return target


def read(name: str) -> dict[str, Any] | None:
    target = config.OUTBOX_DIR / f"{name}.json"
    if not target.exists():
        return None
    return json.loads(target.read_text(encoding="utf-8"))


def list_outbox() -> dict[str, dict[str, Any]]:
    """Map filename-stem -> {produced_at, count} for pending envelopes."""
    config.ensure_dirs()
    result: dict[str, dict[str, Any]] = {}
    for path in sorted(config.OUTBOX_DIR.glob("*.json")):
        try:
            envelope = json.loads(path.read_text(encoding="utf-8"))
        except (json.JSONDecodeError, OSError):
            continue
        result[path.stem] = {
            "produced_at": envelope.get("produced_at"),
            "count": envelope.get("count", 0),
        }
    return result


def mark_imported(name: str) -> Path | None:
    """Move an outbox envelope to outbox/imported/ (called after backend import)."""
    source = config.OUTBOX_DIR / f"{name}.json"
    if not source.exists():
        return None
    config.ensure_dirs()
    stamped = config.OUTBOX_IMPORTED_DIR / f"{name}.{utcnow().strftime('%Y%m%dT%H%M%S')}.json"
    os.replace(source, stamped)
    return stamped
