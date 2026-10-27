"""HTTP client with retries, exponential backoff, and raw-response caching."""

from __future__ import annotations

import hashlib
import json
import time
from collections.abc import Callable, Mapping
from pathlib import Path
from typing import Any

import httpx

from . import config


class HttpError(Exception):
    """Raised when a request cannot be completed after retries."""

    def __init__(self, message: str, *, url: str = "", status_code: int | None = None):
        super().__init__(message)
        self.url = url
        self.status_code = status_code


class PoliteHttp:
    """GET-oriented client that throttles, retries with backoff, and caches."""

    def __init__(
        self,
        *,
        user_agent: str | None = None,
        min_interval: float | None = None,
        timeout: float | None = None,
        max_retries: int | None = None,
        backoff_sec: float | None = None,
        cache_dir: Path | None = None,
        transport: httpx.BaseTransport | None = None,
        sleep: Callable[[float], None] = time.sleep,
    ) -> None:
        self._user_agent = user_agent or config.USER_AGENT
        self._min_interval = config.REQUEST_DELAY_SEC if min_interval is None else min_interval
        self._timeout = config.REQUEST_TIMEOUT_SEC if timeout is None else timeout
        self._max_retries = config.MAX_RETRIES if max_retries is None else max_retries
        self._backoff_sec = config.RETRY_BACKOFF_SEC if backoff_sec is None else backoff_sec
        # Sources pass cache=True; without a dir the cache silently no-ops, so
        # default to the shared raw-cache dir (per-request caching is still
        # opt-in via cache=True).
        self._cache_dir = config.RAW_CACHE_DIR if cache_dir is None else cache_dir
        self._sleep = sleep
        self._last_request: dict[str, float] = {}
        self._client = httpx.Client(
            headers={"User-Agent": self._user_agent, "Accept": "*/*"},
            timeout=self._timeout,
            follow_redirects=True,
            transport=transport,
        )

    def close(self) -> None:
        self._client.close()

    def __enter__(self) -> PoliteHttp:
        return self

    def __exit__(self, *exc: object) -> None:
        self.close()

    def _throttle(self, url: str) -> None:
        if self._min_interval <= 0:
            return
        host = httpx.URL(url).host or ""
        last = self._last_request.get(host)
        if last is not None:
            wait = self._min_interval - (time.monotonic() - last)
            if wait > 0:
                self._sleep(wait)
        self._last_request[host] = time.monotonic()

    def _cache_path(
        self, url: str, params: Mapping[str, Any] | None, key: str | None
    ) -> Path | None:
        if self._cache_dir is None:
            return None
        raw = key or json.dumps({"url": url, "params": dict(params or {})}, sort_keys=True)
        digest = hashlib.sha1(raw.encode("utf-8")).hexdigest()
        return self._cache_dir / f"{digest}.txt"

    def get_text(
        self,
        url: str,
        *,
        params: Mapping[str, Any] | None = None,
        cache: bool = False,
        cache_ttl_sec: int | None = None,
        cache_key: str | None = None,
    ) -> str:
        ttl = config.RAW_CACHE_TTL_SEC if cache_ttl_sec is None else cache_ttl_sec
        cache_path = self._cache_path(url, params, cache_key) if cache else None
        if cache_path is not None and cache_path.exists():
            age = time.time() - cache_path.stat().st_mtime
            if age < ttl:
                return cache_path.read_text(encoding="utf-8")

        last_error: Exception | None = None
        for attempt in range(1, self._max_retries + 1):
            self._throttle(url)
            try:
                response = self._client.get(url, params=dict(params or {}))
            except httpx.HTTPError as exc:
                last_error = exc
                if attempt < self._max_retries:
                    self._sleep(self._backoff_sec * (2 ** (attempt - 1)))
                continue

            if response.status_code == 200:
                text = response.text
                if cache_path is not None:
                    cache_path.parent.mkdir(parents=True, exist_ok=True)
                    cache_path.write_text(text, encoding="utf-8")
                return text

            if response.status_code in (429,) or response.status_code >= 500:
                last_error = HttpError(
                    f"HTTP {response.status_code} from {url}",
                    url=url,
                    status_code=response.status_code,
                )
                if attempt < self._max_retries:
                    self._sleep(self._backoff_sec * (2 ** (attempt - 1)))
                continue

            raise HttpError(
                f"HTTP {response.status_code} from {url}",
                url=url,
                status_code=response.status_code,
            )

        raise HttpError(
            f"request failed after {self._max_retries} attempts: {url} ({last_error})",
            url=url,
        )

    def get_json(
        self,
        url: str,
        *,
        params: Mapping[str, Any] | None = None,
        cache: bool = False,
        cache_ttl_sec: int | None = None,
        cache_key: str | None = None,
    ) -> Any:
        text = self.get_text(
            url, params=params, cache=cache, cache_ttl_sec=cache_ttl_sec, cache_key=cache_key
        )
        try:
            return json.loads(text)
        except json.JSONDecodeError as exc:
            raise HttpError(f"invalid JSON from {url}: {exc}", url=url) from exc
