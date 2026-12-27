from fastapi import APIRouter

from app.schemas import UrgencyPredictRequest, UrgencyPredictResponse
from app.services.ml_service import MODEL_PATH, is_model_loaded, predict_urgency_scores

router = APIRouter(prefix="/ml", tags=["Machine Learning"])


@router.get("/status")
def ml_status():
    return {
        "model_loaded": is_model_loaded(),
        "model_path": str(MODEL_PATH.name),
    }


@router.post("/predict-urgency", response_model=UrgencyPredictResponse)
def predict_urgency(payload: UrgencyPredictRequest):
    result = predict_urgency_scores(
        food_category=payload.food_category,
        quantity=payload.quantity,
        hours_until_expiry=payload.hours_until_expiry,
        distance_km=payload.distance_km,
        pickup_hour=payload.pickup_hour,
    )
    return UrgencyPredictResponse(**result)
