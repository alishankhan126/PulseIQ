"""SEC EDGAR: company ticker->CIK map, recent filings, 8-K item 5.02 snippets.

Verified against the live APIs (2026-10-27):

- ``GET www.sec.gov/files/company_tickers.json`` -> records
  ``{cik_str, ticker, title}`` (one flat dict keyed by row index).
- ``GET data.sec.gov/submissions/CIK{cik:010d}.json`` -> ``filings.recent``
  parallel arrays; 8-K rows carry an ``items`` field like ``"2.02,9.01"`` or
  ``"5.02"`` — no document parsing needed to know *that* a filing covers
  Item 5.02 (departure/election of directors, appointment of officers).
- Filing document ``www.sec.gov/Archives/edgar/data/{cik}/{acc_nodash}/{doc}``
  -> HTML; the item body is extracted with a tag-stripped snippet search.

EDGAR fair-access policy: requests carry the identified ``SEC_USER_AGENT``
(set a real contact in .env) and every call goes through PoliteHttp's
per-host throttle (1 s default, well under the 10 req/s limit).
"""

from __future__ import annotations

import html as html_lib
import logging
import re
from typing import Any

from .. import config
from ..http import PoliteHttp

logger = logging.getLogger(__name__)

TICKERS_URL = "https://www.sec.gov/files/company_tickers.json"
SUBMISSIONS_URL = "https://data.sec.gov/submissions/CIK{cik:010d}.json"
ARCHIVE_URL = "https://www.sec.gov/Archives/edgar/data/{cik}/{acc}/{doc}"

_TICKERS_TTL_SEC = 24 * 3600  # company map changes rarely
_SUBMISSIONS_TTL_SEC = 3600  # filing lists turn over hourly
_DOCUMENT_TTL_SEC = 24 * 3600  # filed documents never change
_PROFILE_TTL_SEC = 7 * 24 * 3600  # company identity metadata changes infrequently

_TAG_RE = re.compile(r"<[^>]+>")
_WS_RE = re.compile(r"\s+")
_CONTACT_EMAIL_RE = re.compile(r"[\w.+-]+@([\w.-]+\.[A-Za-z]{2,})")
_ITEM_502_RE = re.compile(r"item\s*5\.02", re.I)
# The section header ("Item 5.02 Departure of Directors or Principal
# Officers; Election of Directors; Appointment of Principal Officers.") ends
# with a period shortly after the marker — skip it so the snippet starts at
# the actual filing body.
_HEADER_LOOKAHEAD = 160


def _require_sec_user_agent() -> None:
    """Prevent SEC requests with the repository's example contact address."""
    user_agent = config.SEC_USER_AGENT.strip()
    match = _CONTACT_EMAIL_RE.search(user_agent)
    domain = match.group(1).lower() if match else ""
    if (
        not user_agent.lower().startswith("pulseiq")
        or not match
        or domain in {"example.com", "example.org", "example.net"}
    ):
        raise RuntimeError(
            "SEC_USER_AGENT must identify PulseIQ and include a real contact email. "
            "Set it in python/.env before requesting SEC EDGAR data."
        )


def fetch_ticker_ciks(http: PoliteHttp | None = None) -> dict[str, int]:
    """``{TICKER: CIK}`` for every SEC-registered company (cached 24h)."""
    _require_sec_user_agent()
    own = http is None
    client = http or PoliteHttp(user_agent=config.SEC_USER_AGENT)
    try:
        payload = client.get_json(
            TICKERS_URL,
            cache=True,
            cache_ttl_sec=_TICKERS_TTL_SEC,
            cache_key="sec_company_tickers",
        )
        result: dict[str, int] = {}
        if isinstance(payload, dict):
            for record in payload.values():
                if not isinstance(record, dict):
                    continue
                ticker = str(record.get("ticker") or "").strip().upper()
                cik = record.get("cik_str")
                if ticker and isinstance(cik, int):
                    result.setdefault(ticker, cik)
        return result
    finally:
        if own:
            client.close()


def fetch_company_profile(http: PoliteHttp, cik: int) -> dict[str, Any]:
    """Fetch SEC identity metadata for one company, cached for one week."""
    _require_sec_user_agent()
    payload = http.get_json(
        SUBMISSIONS_URL.format(cik=cik),
        cache=True,
        cache_ttl_sec=_PROFILE_TTL_SEC,
        cache_key=f"sec_profile_{cik}",
    )
    if not isinstance(payload, dict):
        raise ValueError(f"SEC profile response for CIK {cik} was not an object")

    exchanges = payload.get("exchanges")
    exchange = next(
        (str(value).strip() for value in exchanges if str(value).strip()),
        "",
    ) if isinstance(exchanges, list) else ""
    name = str(payload.get("name") or "").strip()
    if not name:
        raise ValueError(f"SEC profile response for CIK {cik} has no company name")

    return {
        "cik": cik,
        "name": name,
        "sic": str(payload.get("sic") or "").strip(),
        "sic_description": str(payload.get("sicDescription") or "").strip(),
        "exchange": exchange,
    }


def fetch_recent_filings(http: PoliteHttp, cik: int) -> list[dict[str, Any]]:
    """Flattened recent-filing rows (cached 1h). Never raises on shape drift."""
    _require_sec_user_agent()
    payload = http.get_json(
        SUBMISSIONS_URL.format(cik=cik),
        cache=True,
        cache_ttl_sec=_SUBMISSIONS_TTL_SEC,
        cache_key=f"sec_submissions_{cik}",
    )
    recent_node = payload.get("filings") if isinstance(payload, dict) else None
    recent = recent_node.get("recent") if isinstance(recent_node, dict) else None
    if not isinstance(recent, dict):
        return []
    forms = recent.get("form") or []
    dates = recent.get("filingDate") or []
    accessions = recent.get("accessionNumber") or []
    items = recent.get("items") or []
    documents = recent.get("primaryDocument") or []
    descriptions = recent.get("primaryDocDescription") or []

    filings: list[dict[str, Any]] = []
    for i in range(min(len(forms), len(dates), len(accessions))):
        filings.append(
            {
                "form": str(forms[i] or ""),
                "filing_date": str(dates[i] or ""),
                "accession": str(accessions[i] or ""),
                "items": str(items[i] if i < len(items) else ""),
                "primary_document": str(documents[i] if i < len(documents) else ""),
                "description": str(descriptions[i] if i < len(descriptions) else ""),
            }
        )
    return filings


def filing_url(cik: int, accession: str, primary_document: str) -> str:
    return ARCHIVE_URL.format(
        cik=cik, acc=accession.replace("-", ""), doc=primary_document
    )


def extract_item_502_snippet(page_html: str, max_chars: int = 600) -> str:
    """Strip tags and return the text of the Item 5.02 section (best effort).

    EDGAR 8-Ks follow ``Item 5.02 <header>. <body>``; the header line is
    skipped when present so the snippet starts at real content. Empty string
    when the document does not contain the item (e.g. an exhibit-only
    wrapper).
    """
    plain = html_lib.unescape(_TAG_RE.sub(" ", page_html))
    plain = _WS_RE.sub(" ", plain).strip()
    match = _ITEM_502_RE.search(plain)
    if not match:
        return ""
    start = match.start()
    header_end = plain.find(". ", start, start + _HEADER_LOOKAHEAD)
    if header_end != -1:
        start = header_end + 2
    snippet = plain[start : start + max_chars]
    # Prefer cutting at a sentence boundary inside the window.
    last_period = max(snippet.rfind(". "), snippet.rfind("! "), snippet.rfind("? "))
    if last_period >= max_chars // 2:
        snippet = snippet[: last_period + 1]
    # Trim dangling punctuation at the edges but keep a sentence-final period.
    return snippet.lstrip(" \t.;:").rstrip(" ;:")


def fetch_item_502_snippet(
    http: PoliteHttp, cik: int, accession: str, primary_document: str
) -> str:
    """Fetch the filing document and extract the Item 5.02 body (cached 24h)."""
    _require_sec_user_agent()
    if not primary_document:
        return ""
    url = filing_url(cik, accession, primary_document)
    page = http.get_text(url, cache=True, cache_ttl_sec=_DOCUMENT_TTL_SEC)
    snippet = extract_item_502_snippet(page)
    if not snippet:
        logger.debug("no item 5.02 body found in %s", url)
    return snippet
