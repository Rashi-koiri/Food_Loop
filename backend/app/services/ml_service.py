from datetime import datetime, timezone
from functools import lru_cache
from pathlib import Path
from typing import Any, Dict, Optional

import joblib
import pandas as pd

# Repo root is two levels above backend/app/services/ -> backend/ -> Food_Loop/
REPO_ROOT = Path(__file__).resolve().parents[3]
MODEL_PATH = REPO_ROOT / "ml" / "models" / "urgency_model.joblib"

VALID_CATEGORIES = {"cooked_meals", "produce", "bakery", "dairy", "packaged", "other"}


@lru_cache(maxsize=1)
def _load_model() -> Optional[Any]:
    if not MODEL_PATH.exists():
        return None
    try:
        return joblib.load(MODEL_PATH)
    except Exception:
        return None


def _heuristic_urgency(hours_until_expiry: float) -> Dict[str, Any]:
    if hours_until_expiry <= 6:
        return {
            "urgency_level": "high",
            "probabilities": {"high": 0.85, "medium": 0.12, "low": 0.03},
            "model_loaded": False,
        }
    if hours_until_expiry <= 24:
        return {
            "urgency_level": "medium",
            "probabilities": {"high": 0.15, "medium": 0.72, "low": 0.13},
            "model_loaded": False,
        }
    return {
        "urgency_level": "low",
        "probabilities": {"high": 0.05, "medium": 0.18, "low": 0.77},
        "model_loaded": False,
    }


def predict_urgency_scores(
    food_category: str,
    quantity: float,
    hours_until_expiry: float,
    distance_km: float = 5.0,
    pickup_hour: Optional[int] = None,
) -> Dict[str, Any]:
    """Predict food spoilage/rescue urgency using the trained scikit-learn pipeline."""
    category = food_category if food_category in VALID_CATEGORIES else "other"
    clamped_hours = max(0.1, float(hours_until_expiry))
    clamped_qty = max(1.0, float(quantity))
    clamped_dist = max(0.1, float(distance_km))
    hour = int(pickup_hour) if pickup_hour is not None else datetime.now(timezone.utc).hour
    hour = max(0, min(23, hour))

    model = _load_model()
    if model is None:
        return _heuristic_urgency(clamped_hours)

    features = pd.DataFrame(
        [
            {
                "food_category": category,
                "quantity": clamped_qty,
                "hours_until_expiry": clamped_hours,
                "distance_km": clamped_dist,
                "pickup_hour": hour,
            }
        ]
    )

    prediction = str(model.predict(features)[0])
    raw_probs = model.predict_proba(features)[0]
    probabilities = {
        str(label): round(float(prob), 4)
        for label, prob in zip(model.classes_, raw_probs)
    }
    return {
        "urgency_level": prediction,
        "probabilities": probabilities,
        "model_loaded": True,
    }


def is_model_loaded() -> bool:
    return _load_model() is not None
