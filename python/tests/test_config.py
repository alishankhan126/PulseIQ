from pulseiq_scrape import config


def test_universe_nonempty_unique():
    assert len(config.UNIVERSE) > 0
    assert len(config.UNIVERSE) == len(set(config.UNIVERSE))
    assert all(t == t.upper() for t in config.UNIVERSE)


def test_cadence_positive_ints():
    for name, seconds in config.CADENCE.items():
        assert isinstance(seconds, int), name
        assert seconds > 0, name


def test_freshness_defaults():
    assert config.NEWS_MAX_AGE_HOURS == 24
    assert config.EVENT_NEWS_MAX_AGE_DAYS == 3


def test_summary_keys():
    summary = config.summary()
    for key in ("universe", "cadence", "news_max_age_hours", "request_delay_sec"):
        assert key in summary


def test_ensure_dirs_creates_all():
    config.ensure_dirs()
    for directory in config.ALL_DIRS:
        assert directory.exists()
