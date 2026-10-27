from __future__ import annotations

import httpx
import pytest

from pulseiq_scrape.http import HttpError, PoliteHttp


def _client(handler, **kwargs) -> PoliteHttp:
    sleeps: list[float] = kwargs.pop("_sleeps", None)
    if sleeps is None:
        sleeps = []
    return PoliteHttp(
        min_interval=kwargs.pop("min_interval", 0),
        max_retries=kwargs.pop("max_retries", 3),
        backoff_sec=kwargs.pop("backoff_sec", 0.01),
        cache_dir=kwargs.pop("cache_dir", None),
        transport=httpx.MockTransport(handler),
        sleep=sleeps.append if sleeps is not None else (lambda _s: None),
        **kwargs,
    )


def test_get_text_success():
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, text="hello world")

    with _client(handler) as http:
        assert http.get_text("https://example.com/x") == "hello world"


def test_get_json_success():
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json={"ok": True})

    with _client(handler) as http:
        assert http.get_json("https://example.com/x") == {"ok": True}


def test_retries_on_500_then_succeeds():
    calls = {"n": 0}
    sleeps: list[float] = []

    def handler(request: httpx.Request) -> httpx.Response:
        calls["n"] += 1
        if calls["n"] < 3:
            return httpx.Response(500)
        return httpx.Response(200, text="recovered")

    with _client(handler, max_retries=3, _sleeps=sleeps) as http:
        assert http.get_text("https://example.com/x") == "recovered"
    assert calls["n"] == 3
    # backoff: 0.01 * 2^0, 0.01 * 2^1
    assert sleeps == [0.01, 0.02]


def test_gives_up_after_max_retries():
    calls = {"n": 0}

    def handler(request: httpx.Request) -> httpx.Response:
        calls["n"] += 1
        return httpx.Response(500)

    with _client(handler, max_retries=2) as http:
        with pytest.raises(HttpError, match="after 2 attempts"):
            http.get_text("https://example.com/x")
    assert calls["n"] == 2


def test_4xx_fails_immediately():
    calls = {"n": 0}

    def handler(request: httpx.Request) -> httpx.Response:
        calls["n"] += 1
        return httpx.Response(404)

    with _client(handler, max_retries=3) as http:
        with pytest.raises(HttpError) as excinfo:
            http.get_text("https://example.com/x")
    assert excinfo.value.status_code == 404
    assert calls["n"] == 1  # no retry on 4xx


def test_backoff_on_429():
    calls = {"n": 0}
    sleeps: list[float] = []

    def handler(request: httpx.Request) -> httpx.Response:
        calls["n"] += 1
        if calls["n"] == 1:
            return httpx.Response(429)
        return httpx.Response(200, text="ok")

    with _client(handler, max_retries=2, _sleeps=sleeps) as http:
        assert http.get_text("https://example.com/x") == "ok"
    assert calls["n"] == 2
    assert len(sleeps) == 1


def test_throttle_sleeps_between_same_host_requests():
    calls = {"n": 0}
    sleeps: list[float] = []

    def handler(request: httpx.Request) -> httpx.Response:
        calls["n"] += 1
        return httpx.Response(200, text="ok")

    with _client(handler, min_interval=5.0, _sleeps=sleeps) as http:
        http.get_text("https://example.com/a")
        http.get_text("https://example.com/b")
    assert calls["n"] == 2
    assert sleeps and sleeps[0] > 0  # second request was delayed


def test_raw_cache_serves_second_request(tmp_path):
    calls = {"n": 0}

    def handler(request: httpx.Request) -> httpx.Response:
        calls["n"] += 1
        return httpx.Response(200, text="cached body")

    with _client(handler, cache_dir=tmp_path) as http:
        first = http.get_text("https://example.com/x", cache=True, cache_ttl_sec=60)
        second = http.get_text("https://example.com/x", cache=True, cache_ttl_sec=60)
    assert first == second == "cached body"
    assert calls["n"] == 1  # second served from disk cache


def test_cache_respects_ttl_expiry(tmp_path):
    calls = {"n": 0}

    def handler(request: httpx.Request) -> httpx.Response:
        calls["n"] += 1
        return httpx.Response(200, text=f"body-{calls['n']}")

    with _client(handler, cache_dir=tmp_path) as http:
        http.get_text("https://example.com/x", cache=True, cache_ttl_sec=-1)  # expired
        http.get_text("https://example.com/x", cache=True, cache_ttl_sec=-1)
    assert calls["n"] == 2  # both fetched fresh


def test_invalid_json_raises():
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, text="not json {")

    with _client(handler) as http:
        with pytest.raises(HttpError, match="invalid JSON"):
            http.get_json("https://example.com/x")
