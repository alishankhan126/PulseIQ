"""FinBERT job: score fresh pipeline news rows and publish a news_sentiment envelope."""

from __future__ import annotations

import logging
from datetime import timedelta
from math import isfinite

from ..models import iso
from ..outbox import publish
from ..sentiment_model import score_texts
from ..store import Store
from . import job

logger = logging.getLogger(__name__)


@job("score_sentiment", "FinBERT scoring for fresh news rows -> outbox/news_sentiment.json")
def score_sentiment() -> dict:
    with Store() as store:
        rows = store.unscored_news(since_hours=24, limit=128)
        if not rows:
            return {"rows": 0, "message": "no unscored fresh news rows"}

        texts = [f"{row.title}. {row.summary[:400]}".strip() for row in rows]
        scored = score_texts(texts)
        if scored is None:
            raise RuntimeError("FinBERT scorer unavailable")
        if len(scored) != len(rows):
            raise RuntimeError(
                f"FinBERT returned {len(scored)} scores for {len(rows)} headlines"
            )

        payload: list[dict] = []
        for row, result in zip(rows, scored, strict=True):
            label = str(result["label"]).lower()
            score = float(result["score"])
            confidence = float(result["confidence"])
            if label not in {"positive", "neutral", "negative"}:
                raise ValueError(f"FinBERT returned unsupported sentiment label: {label!r}")
            if not isfinite(score) or not -1 <= score <= 1:
                raise ValueError(f"FinBERT returned invalid sentiment score: {score!r}")
            if not isfinite(confidence) or not 0 <= confidence <= 1:
                raise ValueError(f"FinBERT returned invalid confidence: {confidence!r}")
            payload.append(
                {
                    "item_id": row.item_id,
                    "ticker": row.ticker,
                    "label": label,
                    "score": score,
                    "confidence": confidence,
                    "model": "ProsusAI/finbert",
                    "scored_at": iso(),
                }
            )

        publish(
            "news_sentiment",
            payload,
            job="score_sentiment",
            stale_check=("scored_at", timedelta(hours=24)),
        )
        store.mark_scored(payload)
        return {"rows": len(payload), "message": f"scored {len(payload)} fresh headlines"}
