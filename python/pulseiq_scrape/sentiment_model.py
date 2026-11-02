"""FinBERT sentiment scoring for fresh pipeline headlines.

The model loading is deliberately lazy: all torch/transformers imports happen
inside the loader functions so tests and `run.py list` do not import the heavy
ML stack unless a scoring call actually needs it.
"""

from __future__ import annotations

from collections.abc import Callable, Sequence
from typing import Any

DEFAULT_MODEL_NAME = "ProsusAI/finbert"
_MODEL_CACHE: dict[str, dict[str, Any]] = {}


def _normalize_label_name(raw: str) -> str:
    label = str(raw).strip().lower()
    aliases = {
        "pos": "positive",
        "positive": "positive",
        "neu": "neutral",
        "neutral": "neutral",
        "neg": "negative",
        "negative": "negative",
    }
    return aliases.get(label, label)


def score_probability_vector(
    probabilities: Sequence[float],
    id2label: dict[int, str] | None = None,
) -> dict[str, float | str]:
    """Convert a probability vector into label/score/confidence metadata.

    This is the strict, model-agnostic scoring contract described in the Phase 12
    plan: label comes from the model's actual id2label mapping, score is pos - neg,
    and confidence is the max probability in the vector.
    """
    if not probabilities:
        raise ValueError("probabilities cannot be empty")

    values = [float(value) for value in probabilities]
    best_index = max(range(len(values)), key=lambda index: values[index])
    if id2label is not None:
        raw_label = str(id2label.get(best_index, best_index))
        label = _normalize_label_name(raw_label)
        lookup = {
            _normalize_label_name(str(v)): float(values[idx])
            for idx, v in id2label.items()
        }
    else:
        label = "neutral"
        lookup = {
            str(index): float(value)
            for index, value in enumerate(values)
        }

    pos = lookup.get("positive")
    neg = lookup.get("negative")
    if pos is None and "pos" in lookup:
        pos = lookup["pos"]
    if neg is None and "neg" in lookup:
        neg = lookup["neg"]

    score = float((pos or 0.0) - (neg or 0.0))
    return {
        "label": label,
        "score": score,
        "confidence": float(values[best_index]),
    }


def load_model(model_name: str = DEFAULT_MODEL_NAME) -> dict[str, Any]:
    """Lazy-load the FinBERT model and tokenizer, with module-level caching."""
    if model_name in _MODEL_CACHE:
        return _MODEL_CACHE[model_name]

    try:
        import torch
        from transformers import AutoModelForSequenceClassification, AutoTokenizer
    except Exception as exc:  # pragma: no cover - environment-dependent import path
        raise RuntimeError(
            f"Could not import torch/transformers for FinBERT model '{model_name}'"
        ) from exc

    try:
        tokenizer = AutoTokenizer.from_pretrained(model_name)
        model = AutoModelForSequenceClassification.from_pretrained(model_name)
    except Exception as exc:  # pragma: no cover - exact model download failure depends on runtime
        raise RuntimeError(f"Could not load FinBERT model '{model_name}'") from exc

    model.eval()
    bundle = {"model": model, "tokenizer": tokenizer, "torch": torch}
    _MODEL_CACHE[model_name] = bundle
    return bundle


def score_texts(
    texts: Sequence[str],
    *,
    model_name: str = DEFAULT_MODEL_NAME,
    scorer: Callable[[Sequence[str]], list[dict[str, Any]]] | None = None,
) -> list[dict[str, Any]] | None:
    """Score each text with FinBERT or return the injected test scorer result.

    Returns a list of dicts shaped: {"label": "positive|neutral|negative",
    "score": float[-1,1], "confidence": float[0,1]}.
    """
    if texts is None:
        return None
    if not texts:
        return []
    if scorer is not None:
        return list(scorer(texts))

    try:
        bundle = load_model(model_name)
    except RuntimeError:
        raise

    tokenizer = bundle["tokenizer"]
    model = bundle["model"]
    torch = bundle["torch"]

    encoded = tokenizer(
        list(texts),
        padding=True,
        truncation=True,
        max_length=256,
        return_tensors="pt",
    )
    with torch.no_grad():
        logits = model(**encoded).logits
        probabilities = torch.softmax(logits, dim=-1)

    scored: list[dict[str, Any]] = []
    id2label = model.config.id2label
    for row in probabilities:
        vector = row.tolist()
        scored.append(score_probability_vector(vector, id2label))
    return scored
