from pulseiq_scrape.models import NewsItem, PriceBar, ScrapedEvent, news_hash


def test_news_hash_stable_and_sensitive():
    h1 = news_hash("https://example.com/a", "Apple hits record")
    h2 = news_hash("https://example.com/a", "Apple HITS record")
    h3 = news_hash("https://example.com/b", "Apple hits record")
    assert h1 == h2  # case-insensitive title
    assert h1 != h3  # url-sensitive


def test_news_item_auto_id():
    item = NewsItem(
        ticker="AAPL",
        title="Headline",
        url="https://example.com/x",
        source="rss",
        published_at="2026-10-26T10:00:00+00:00",
    )
    assert item.item_id == news_hash("https://example.com/x", "Headline")
    d = item.to_dict()
    assert d["ticker"] == "AAPL"
    assert set(d) == {
        "ticker",
        "title",
        "url",
        "source",
        "published_at",
        "summary",
        "item_id",
        "scraped_at",
    }


def test_price_bar_to_dict():
    bar = PriceBar(
        ticker="NVDA",
        date="2026-10-24",
        open=180.0,
        high=185.0,
        low=178.0,
        close=183.5,
        volume=1_000_000,
        as_of="2026-10-24T20:00:00+00:00",
    )
    d = bar.to_dict()
    assert d["close"] == 183.5
    assert d["ticker"] == "NVDA"


def test_scraped_event_to_dict():
    event = ScrapedEvent(
        id="earnings:NVDA:2026-10-28",
        type="earnings",
        company_id="nvda",
        ticker="NVDA",
        title="NVDA earnings",
        date="2026-10-28",
        status="upcoming",
        description="Q3 FY2027",
        tags=["earnings"],
        data={"eps_estimate": 1.2},
        source="nasdaq",
        source_url="https://example.com/e",
    )
    d = event.to_dict()
    assert d["id"] == "earnings:NVDA:2026-10-28"
    assert d["type"] == "earnings"
    assert d["data"]["eps_estimate"] == 1.2
