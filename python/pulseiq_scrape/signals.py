"""Headline signal classification: leadership + merger/M&A event detection.

Precision-first keyword rules (no ML, no over-claiming): a headline becomes an
event only when a high-signal personnel/M&A verb matches, and appointment
verbs additionally require a recognizable role. Patterns were written against
real universe headlines (2026-10-27) and are deliberately conservative —
anything ambiguous returns ``None`` and stays a plain news item.

Person extraction is best-effort: names come from common headline grammars
("appoints X as", "X to step down as") and are omitted when not found — the
client's ``LeadershipData`` treats them as optional fields.
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from datetime import datetime

# -- roles -------------------------------------------------------------------

ROLE_PATTERNS: list[tuple[str, re.Pattern[str]]] = [
    # Headlines often drop the trailing "officer" ("named chief executive").
    ("Chief Executive Officer", re.compile(r"\b(?:chief executive(?:\s+officer)?|ceo)\b", re.I)),
    ("Chief Financial Officer", re.compile(r"\b(?:chief financial(?:\s+officer)?|cfo)\b", re.I)),
    ("Chief Operating Officer", re.compile(r"\b(?:chief operating(?:\s+officer)?|coo)\b", re.I)),
    ("Chief Technology Officer", re.compile(r"\b(?:chief technology(?:\s+officer)?|cto)\b", re.I)),
    ("President", re.compile(r"\bpresident\b", re.I)),
    ("Chairman", re.compile(r"\b(?:chairman|chairperson)\b", re.I)),
    ("Chair", re.compile(r"\bchair\b", re.I)),
    ("Director / Board", re.compile(r"\b(?:board of directors|director|board seat)\b", re.I)),
]

# -- verbs -------------------------------------------------------------------

# Departures are high-precision on their own ("steps down", "resigns", ...).
DEPARTURE_RE = re.compile(
    r"\b(?:steps?\s+down|resigns?|resigned|resignation|retires?|retired|retirement"
    r"|ousted|departs?|departed|to\s+step\s+(?:down|aside)|to\s+retire"
    r"|transition(?:s)?\s+from|leaves?\s+(?:the\s+)?(?:post|role|company|board))\b",
    re.I,
)

# Appointments need a role *in the headline itself* to avoid noise — summaries
# often mention "president of ..." in unrelated context.
_APPOINT_VERBS = (
    r"appoint(?:s|ed)?|appointment|name(?:s|d)?|tap(?:s|ped)?|pick(?:s)?"
    r"|select(?:s|ed)?|elect(?:s|ed)?|promote(?:s|d)?"
)
APPOINTMENT_RE = re.compile(rf"\b(?:{_APPOINT_VERBS})\b", re.I)

MERGER_RE = re.compile(
    r"\b(?:acquires?|acquired|acquisition|to\s+acquire|agrees?\s+to\s+buy"
    r"|agreed\s+to\s+buy|merger|merges?|to\s+merge|in\s+talks\s+to\s+(?:buy|acquire)"
    r"|deal\s+to\s+(?:buy|acquire)|takeover|combines?)\b",
    re.I,
)

# -- person extraction ---------------------------------------------------------

_CAP_WORD = r"[A-Z][\w.'\u2019-]+"
_NAME = rf"{_CAP_WORD}(?:\s+{_CAP_WORD}){{0,3}}"

INCOMING_AFTER_RE = re.compile(rf"(?:{_APPOINT_VERBS})\s+({_NAME})")
NAMED_BEFORE_RE = re.compile(rf"({_NAME})\s+named\b")
OUTGOING_RE = re.compile(
    rf"({_NAME})\s+(?:will\s+)?(?:steps?\s+down|resigns?|resigned|retires?|retired"
    rf"|departs?|departed|to\s+step\s+down|to\s+retire|transition(?:s)?\s+from)\b"
)

# Words that are context, never part of a person's name — includes universe
# company names that would otherwise leak into captures ("Apple CFO Jane Roe").
_NAME_STOP = frozenset(
    """
    the a an of and to as in for at by from its their his her this that there
    after before when will would has have is are be been could may might
    inc corp ltd company board ceo cfo coo cto cio chair chairman chairperson
    president chief officer executive effective named new former interim co
    senior vice posts post role deal
    apple tesla nvidia microsoft meta amazon reddit arm boeing starbucks
    intel alphabet google shein
    """.split()
)

EFFECTIVE_DATE_RE = re.compile(
    r"\beffective\s+(?:on\s+|as of\s+)?"
    r"((?:January|February|March|April|May|June|July|August|September|October|November|December)"
    r"\s+\d{1,2},\s+\d{4})",
    re.I,
)


@dataclass(frozen=True, slots=True)
class Signal:
    event_type: str  # leadership | merger
    role: str  # display role for LeadershipData ("Chief Executive Officer", ...)
    label: str  # short pattern label used in tags/descriptions


def detect_role(text: str) -> str | None:
    for role, pattern in ROLE_PATTERNS:
        if pattern.search(text):
            return role
    return None


def classify_headline(title: str, summary: str = "") -> Signal | None:
    """Return a Signal when the headline is a personnel or M&A event, else None.

    Departure verbs are precise enough to scan the whole text; appointment
    and M&A matching runs on the headline only (summaries are excerpt-prone
    to false positives like "spokesperson said" near "president").
    """
    if DEPARTURE_RE.search(title) or DEPARTURE_RE.search(summary):
        role = detect_role(title) or detect_role(summary)
        return Signal("leadership", role or "Executive Role", "departure")

    role = detect_role(title)
    if APPOINTMENT_RE.search(title) and role:
        return Signal("leadership", role, "appointment")
    if MERGER_RE.search(title):
        return Signal("merger", role or "", "mna")
    return None


def _clean_name(raw: str) -> str | None:
    """Drop context words from a captured name; None when unusable."""
    words = re.sub(r"\s+", " ", raw).strip(" ,.;:\u2014-").split()
    kept = [
        word
        for word in words
        if word.lower().strip(".") not in _NAME_STOP and not word.lower().endswith("'s")
    ]
    if not kept or len(kept) > 4:
        return None
    return " ".join(kept)


def extract_people(text: str) -> tuple[str | None, str | None]:
    """Best-effort ``(outgoing, incoming)`` from a headline or 8-K snippet."""
    outgoing: str | None = None
    incoming: str | None = None

    match = OUTGOING_RE.search(text)
    if match:
        outgoing = _clean_name(match.group(1))

    match = INCOMING_AFTER_RE.search(text)
    if match:
        candidate = _clean_name(match.group(1))
        if candidate and candidate != outgoing:
            incoming = candidate
    if incoming is None:
        match = NAMED_BEFORE_RE.search(text)
        if match:
            candidate = _clean_name(match.group(1))
            if candidate and candidate != outgoing:
                incoming = candidate

    return outgoing, incoming


def extract_effective_date(text: str, fallback: str) -> str:
    """``effective September 1, 2026`` -> ISO date, else the caller's fallback."""
    match = EFFECTIVE_DATE_RE.search(text)
    if not match:
        return fallback
    try:
        return datetime.strptime(match.group(1), "%B %d, %Y").date().isoformat()
    except ValueError:
        return fallback
