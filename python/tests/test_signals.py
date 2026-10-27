from __future__ import annotations

from pulseiq_scrape.signals import (
    classify_headline,
    detect_role,
    extract_effective_date,
    extract_people,
)


def test_classify_departure_in_title():
    signal = classify_headline("Apple CEO Tim Cook to step down as chief executive")
    assert signal is not None
    assert signal.event_type == "leadership"
    assert signal.role == "Chief Executive Officer"
    assert signal.label == "departure"


def test_classify_departure_in_summary_uses_summary_role():
    signal = classify_headline(
        "Apple shakeup looms",
        "Chief Financial Officer Luca Maestri will step down next month.",
    )
    assert signal is not None
    assert signal.event_type == "leadership"
    assert signal.role == "Chief Financial Officer"


def test_classify_appointment_requires_role_in_title():
    assert classify_headline("Apple names John Ternus chief executive") is not None
    # role only in the summary -> refused (precision rule)
    assert (
        classify_headline(
            "Apple picks new supplier for AR glasses",
            "chief executive said the deal matters.",
        )
        is None
    )
    # verb in the title but no recognizable role -> refused
    assert classify_headline("Apple names Ternus to lead hardware") is None


def test_classify_merger_on_title_only():
    signal = classify_headline("Nvidia agrees to buy ARM in blockbuster deal")
    assert signal is not None
    assert signal.event_type == "merger"
    assert signal.label == "mna"
    # acquisition chatter only in the summary stays a plain headline
    assert (
        classify_headline("Chip stocks rally", "analysts revisited the old merger.")
        is None
    )


def test_classify_plain_headline_returns_none():
    assert classify_headline("Apple beats revenue estimates as services grow") is None
    assert classify_headline("") is None


def test_detect_role_variants():
    assert detect_role("Jane Doe named chief financial officer") == "Chief Financial Officer"
    assert detect_role("Interim president steps in") == "President"
    assert detect_role("board of directors approved the plan") == "Director / Board"
    assert detect_role("no title here") is None


def test_extract_people_outgoing():
    outgoing, incoming = extract_people("Tim Cook to step down as chief executive")
    assert outgoing == "Tim Cook"
    assert incoming is None


def test_extract_people_strips_context_words():
    outgoing, _ = extract_people("Apple CEO Tim Cook to step down")
    assert outgoing == "Tim Cook"


def test_extract_people_incoming_appointed_after_verb():
    outgoing, incoming = extract_people("Apple appoints John Ternus as chief executive")
    assert outgoing is None
    assert incoming == "John Ternus"


def test_extract_people_incoming_named_before_verb():
    outgoing, incoming = extract_people("Ternus named chief executive")
    assert outgoing is None
    assert incoming == "Ternus"


def test_extract_people_no_signal():
    assert extract_people("shares rallied after hours") == (None, None)


def test_extract_effective_date_parsing():
    text = "The transition is effective September 1, 2026 and completes in Q4."
    assert extract_effective_date(text, fallback="2026-01-15") == "2026-09-01"
    # absent -> fallback; unparseable -> fallback
    assert extract_effective_date("no date here", fallback="2026-01-15") == "2026-01-15"
    assert (
        extract_effective_date("effective February 30, 2026", fallback="2026-01-15")
        == "2026-01-15"
    )
