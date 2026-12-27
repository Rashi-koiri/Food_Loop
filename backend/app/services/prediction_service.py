"""Placeholder interface for future ML predictions (Hard Rule 9).

No trained ML model is integrated in the backend yet. This module MUST NOT
import or call anything inside ml/, and MUST NOT return fake numbers, sample
predictions, or made-up forecasts.
"""

from abc import ABC, abstractmethod
from typing import Any

from app.core.exceptions import AppException


class PredictionService(ABC):
    """Abstract interface that routes/services depend on for future ML integration."""

    @abstractmethod
    def predict_urgency(
        self,
        food_category: str,
        quantity: float,
        hours_until_expiry: float,
        distance_km: float,
        pickup_hour: int,
    ) -> dict[str, Any]:
        """Predict donation urgency using the same 5 inputs as ml/predict.py."""

    @abstractmethod
    def predict_demand(
        self,
        area: str,
        category: str,
        date_range: str,
    ) -> dict[str, Any]:
        """Predict surplus/demand for an area, category, and date range."""


class PlaceholderPredictionService(PredictionService):
    """Placeholder implementation indicating ML predictions are not available yet."""

    def predict_urgency(
        self,
        food_category: str,
        quantity: float,
        hours_until_expiry: float,
        distance_km: float,
        pickup_hour: int,
    ) -> dict[str, Any]:
        raise AppException(
            message="ML urgency prediction is not available yet.",
            status_code=501,
            errors=["No trained ML model is integrated yet."],
        )

    def predict_demand(
        self,
        area: str,
        category: str,
        date_range: str,
    ) -> dict[str, Any]:
        raise AppException(
            message="ML demand prediction is not available yet.",
            status_code=501,
            errors=["No trained ML model is integrated yet."],
        )
