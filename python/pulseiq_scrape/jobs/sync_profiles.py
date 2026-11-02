"""sync_profiles — weekly SEC company identity metadata -> outbox/profiles.json."""

from __future__ import annotations

import logging
from datetime import UTC, datetime

from .. import config
from ..http import PoliteHttp
from ..outbox import publish
from ..sources import sec_edgar
from . import job

logger = logging.getLogger(__name__)


def sector_from_sic_description(description: str) -> str | None:
    """Map clear SEC SIC descriptions to the app's broad sector vocabulary."""
    value = description.lower()
    mappings = (
        (
            "healthcare",
            ("pharmaceutical", "biological products", "medical", "hospital", "health care"),
        ),
        ("real_estate", ("real estate", "realty", "reit")),
        ("finance", ("bank", "insurance", "securities", "investment", "financial", "credit")),
        ("utilities", ("electric services", "gas distribution", "water supply", "utilities")),
        ("energy", ("petroleum", "oil and gas", "coal", "energy")),
        ("communication", ("telecommunication", "broadcasting", "cable", "social networking")),
        (
            "consumer",
            ("retail", "restaurants", "apparel", "motor vehicles", "food products", "catalog"),
        ),
        ("materials", ("chemical", "mining", "steel", "metal", "paper products", "materials")),
        ("industrials", ("aerospace", "aircraft", "machinery", "construction", "transportation")),
        ("technology", ("computer", "software", "semiconductor", "data processing", "electronic")),
    )
    for sector, terms in mappings:
        if any(term in value for term in terms):
            return sector
    return None


def _exchange_code(value: str) -> str:
    exchange = value.strip().upper()
    if exchange.startswith("NASDAQ"):
        return "NASDAQ"
    if exchange.startswith("NYSE"):
        return "NYSE"
    if exchange in {"LSE", "LONDON"} or "LONDON" in exchange:
        return "LSE"
    return "OTHER" if exchange else ""


@job("sync_profiles", "Weekly SEC company identity metadata -> outbox/profiles.json")
def sync_profiles(http: PoliteHttp | None = None) -> dict:
    client = http or PoliteHttp(user_agent=config.SEC_USER_AGENT)
    own_client = http is None
    try:
        ciks = sec_edgar.fetch_ticker_ciks(client)
        if not ciks:
            raise RuntimeError("SEC company ticker map returned no profiles")

        updated_at = datetime.now(UTC).isoformat()
        profiles: list[dict[str, object]] = []
        failures = 0
        not_sec_registered = 0
        for ticker in config.UNIVERSE:
            cik = ciks.get(ticker.upper())
            if cik is None:
                not_sec_registered += 1
                continue
            try:
                profile = sec_edgar.fetch_company_profile(client, cik)
            except Exception as exc:
                failures += 1
                logger.warning("SEC profile fetch failed for %s (CIK %s): %s", ticker, cik, exc)
                continue

            exchange = _exchange_code(str(profile.get("exchange") or ""))
            sector = sector_from_sic_description(str(profile.get("sic_description") or ""))
            item: dict[str, object] = {
                "ticker": ticker.upper(),
                "cik": cik,
                "name": profile["name"],
                "sic": profile.get("sic") or None,
                "sic_description": profile.get("sic_description") or None,
                "exchange": exchange or None,
                "profile_updated_at": updated_at,
            }
            if sector:
                item["sector"] = sector
            profiles.append(item)

        if failures and not profiles:
            raise RuntimeError(f"SEC profile fetch failed for all {failures} registered companies")

        publish("profiles", profiles, job="sync_profiles")
        return {
            "rows": len(profiles),
            "message": (
                f"published {len(profiles)} company profiles "
                f"({not_sec_registered} not SEC-registered, {failures} fetch failures)"
            ),
        }
    finally:
        if own_client:
            client.close()
