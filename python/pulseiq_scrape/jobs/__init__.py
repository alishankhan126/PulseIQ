"""Job registry: decorated job functions + cadence metadata.

Jobs are plain callables that do their own fetching/parsing and return a
summary dict ``{"rows": int, "message": str}`` (or None). Each job's cadence
must be declared in ``config.CADENCE``.
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from typing import Any

from .. import config


@dataclass(frozen=True, slots=True)
class JobSpec:
    name: str
    description: str
    cadence_sec: int
    func: Callable[[], Any]


REGISTRY: dict[str, JobSpec] = {}


def job(name: str, description: str) -> Callable[[Callable[[], Any]], Callable[[], Any]]:
    if name not in config.CADENCE:
        raise KeyError(
            f"no cadence configured for job {name!r} — add it to config.CADENCE first"
        )

    def decorator(func: Callable[[], Any]) -> Callable[[], Any]:
        if name in REGISTRY:
            raise ValueError(f"job {name!r} is already registered")
        REGISTRY[name] = JobSpec(
            name=name,
            description=description,
            cadence_sec=config.CADENCE[name],
            func=func,
        )
        return func

    return decorator


def get_job(name: str) -> JobSpec:
    spec = REGISTRY.get(name)
    if spec is None:
        raise KeyError(f"unknown job {name!r} — see `python run.py list`")
    return spec


def all_jobs() -> list[JobSpec]:
    return sorted(REGISTRY.values(), key=lambda spec: spec.name)


# Import job modules at the bottom so their @job decorators run after job()
# is defined. Each module's import triggers registration into REGISTRY.
from . import (  # noqa: E402,F401  (intentional: side-effect imports)
    score_sentiment,
    sync_events,
    sync_leadership,
    sync_news,
    sync_prices,
    sync_profiles,
)
