# ML Integration Guide (`PredictionService`)

This guide explains how the ML teammate can plug the trained urgency model into the FoodLoop backend **without rewriting any routes or `matching_service.py`**.

> **Current status:** No trained ML model is integrated in the backend yet. `PlaceholderPredictionService` returns HTTP `501` ("not available yet"), and `matching_service.py` falls back cleanly to `rule_score` only (`ml_available: false`, ML fields `null`).

---

## 1. Interface to Implement

File: `backend/app/services/prediction_service.py`

Create a class (for example `JoblibPredictionService`) that subclasses **`PredictionService`** and implements:

### `predict_urgency(...)`
Exact 5 inputs (matching `ml/predict.py`):

| Parameter | Type | Description / Format |
|---|---|---|
| `food_category` | `str` | **Lowercase** category matching `ml/data/foodloop_donations.csv`: `cooked_meals`, `produce`, `bakery`, `dairy`, `packaged`, `other` |
| `quantity` | `float` | Numeric donation quantity (`> 0`) |
| `hours_until_expiry` | `float` | Hours left before `pickup_deadline` (`>= 0`) |
| `distance_km` | `float` | Haversine distance in km between donor and NGO |
| `pickup_hour` | `int` | Whole hour `0–23` (`pickup_deadline` converted to IST `UTC+5:30`) |

### Expected Return Value
Return a Python `dict`:
```python
{
    "urgency": "high",          # one of: "high", "medium", "low" (lowercase)
    "probability": 0.84,        # float 0.0 to 1.0 for the predicted label
    "probabilities": {          # optional full class probability map
        "high": 0.84,
        "medium": 0.12,
        "low": 0.04,
    },
}
```

### `predict_demand(area, category, date_range)`
Leave this raising HTTP `501` (`AppException(..., status_code=501)`) until a trained demand forecasting model exists.

---

## 2. How `matching_service.py` Uses Your Output

- **Top-level constants in `app/services/matching_service.py`:**
  - `FINAL_RULE_WEIGHT = 0.75`
  - `FINAL_ML_WEIGHT = 0.25`
  - `ML_URGENCY_POINTS = {"high": 100.0, "medium": 60.0, "low": 20.0}`
- **When `predict_urgency` succeeds:**
  - `ml_urgency`, `ml_probability`, `ml_probabilities` are filled from your dict
  - `ml_available = True`
  - `final_score = round(0.75 * rule_score + 0.25 * ML_URGENCY_POINTS[urgency], 2)`
  - Appends `"ML-predicted urgency: <label> (<pct>% confidence)"` to `reasons`
- **When `predict_urgency` raises any exception (missing file, missing library, incompatible version, etc.):**
  - `matching_service.py` catches it, logs an info message, sets `ml_urgency = None`, `ml_probability = None`, `ml_probabilities = None`, `ml_available = False`, sets `final_score = rule_score`, and explains in `reasons` that ML urgency was unavailable.
  - **Never** invent fake numbers or substitute rule-based urgency as ML.

---

## 3. Where to Wire It In

File: `backend/app/core/dependencies.py`

Replace the return value inside `get_prediction_service()`:

```python
def get_prediction_service() -> PredictionService:
    return YourPredictionService()
```

Keep lazy loading (`joblib.load` inside `try/except`, **not** at module import time) so the FastAPI server still starts cleanly if the model file or packages are absent.

---

## 4. Items to Verify Before Installing ML Packages

`ml/requirements.txt` currently lists unpinned packages (`pandas`, `numpy`, `scikit-learn`, `joblib`). None are installed in `backend/venv` yet (Python `3.14.2`, 64-bit Windows).

Please confirm before adding them to `backend/requirements.txt`:
1. Exact versions of `scikit-learn`, `pandas`, `numpy`, and `joblib` used when saving `ml/models/urgency_model.joblib`.
2. Whether `urgency_model.joblib` loads cleanly under Python `3.14.2` without unpickling errors.
3. Whether `quantity` in the training CSV assumes `kg` or accepts mixed units (`meals`, `packets`, `boxes`, `liters`).
4. Confirm `pickup_hour` should be `pickup_deadline` hour in IST (`0–23`).
5. Confirm whether missing `distance_km` should continue skipping ML (current behavior).
