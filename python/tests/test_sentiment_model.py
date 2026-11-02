import pytest

from pulseiq_scrape.sentiment_model import score_probability_vector


def test_score_probability_vector_uses_id2label_mapping():
    scored = score_probability_vector(
        [0.1, 0.2, 0.7],
        {0: "negative", 1: "neutral", 2: "positive"},
    )

    assert scored == {"label": "positive", "score": 0.6, "confidence": 0.7}


def test_score_probability_vector_does_not_assume_label_order():
    scored = score_probability_vector(
        [0.7, 0.2, 0.1],
        {0: "positive", 1: "negative", 2: "neutral"},
    )

    assert scored["label"] == "positive"
    assert scored["score"] == pytest.approx(0.5)
    assert scored["confidence"] == pytest.approx(0.7)


def test_score_probability_vector_normalizes_finbert_short_labels():
    scored = score_probability_vector(
        [0.1, 0.8, 0.1],
        {0: "NEG", 1: "NEU", 2: "POS"},
    )

    assert scored == {"label": "neutral", "score": 0.0, "confidence": 0.8}


def test_score_probability_vector_rejects_empty_probabilities():
    with pytest.raises(ValueError, match="probabilities cannot be empty"):
        score_probability_vector([])
