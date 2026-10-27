from datetime import UTC, datetime, timedelta

from pulseiq_scrape.freshness import age_of, drop_stale, is_fresh, parse_dt


def test_parse_iso_with_z():
    dt = parse_dt("2026-10-25T12:00:00Z")
    assert dt is not None
    assert dt.tzinfo is not None
    assert dt.year == 2026


def test_parse_date_only():
    dt = parse_dt("2026-10-25")
    assert dt is not None


def test_parse_rfc822():
    dt = parse_dt("Mon, 26 Oct 2026 10:00:00 +0000")
    assert dt is not None
    assert dt.day == 26


def test_parse_epoch():
    dt = parse_dt(1761400000)
    assert dt is not None


def test_parse_none_and_garbage():
    assert parse_dt(None) is None
    assert parse_dt("not a date") is None
    assert parse_dt("") is None


def test_naive_assumed_utc():
    dt = parse_dt("2026-10-25T12:00:00")
    assert dt is not None
    assert dt.utcoffset() == timedelta(0)


def test_is_fresh_boundary():
    now = datetime(2026, 10, 26, 12, 0, 0, tzinfo=UTC)
    window = timedelta(hours=24)
    fresh = now - timedelta(hours=23)
    stale = now - timedelta(hours=25)
    future = now + timedelta(days=2)  # event dates allowed
    assert is_fresh(fresh.isoformat(), window, now=now)
    assert not is_fresh(stale.isoformat(), window, now=now)
    assert is_fresh(future.isoformat(), window, now=now)


def test_is_fresh_missing_ts_is_stale():
    assert not is_fresh(None, timedelta(hours=24))
    assert not is_fresh("garbage", timedelta(hours=24))


def test_drop_stale_with_dicts():
    now = datetime(2026, 10, 26, tzinfo=UTC)
    window = timedelta(hours=24)
    items = [
        {"published_at": (now - timedelta(hours=1)).isoformat(), "title": "keep"},
        {"published_at": (now - timedelta(hours=48)).isoformat(), "title": "drop"},
        {"title": "no timestamp"},
    ]
    kept, dropped = drop_stale(items, "published_at", window, now=now)
    assert len(kept) == 1
    assert kept[0]["title"] == "keep"
    assert dropped == 2


def test_drop_stale_with_objects():
    from pulseiq_scrape.models import NewsItem

    now = datetime(2026, 10, 26, tzinfo=UTC)
    window = timedelta(hours=24)
    fresh = NewsItem(
        ticker="AAPL",
        title="Fresh",
        url="https://example.com/a",
        source="test",
        published_at=(now - timedelta(hours=1)).isoformat(),
    )
    old = NewsItem(
        ticker="AAPL",
        title="Old",
        url="https://example.com/b",
        source="test",
        published_at=(now - timedelta(hours=48)).isoformat(),
    )
    kept, dropped = drop_stale([fresh, old], "published_at", window, now=now)
    assert kept == [fresh]
    assert dropped == 1


def test_age_of():
    now = datetime(2026, 10, 26, 12, 0, 0, tzinfo=UTC)
    ts = "2026-10-26T09:00:00+00:00"
    age = age_of(ts, now=now)
    assert age == timedelta(hours=3)
