
# ==========================================
# FOODLOOP - FOOD URGENCY PREDICTION
# ==========================================

import pandas as pd
import joblib

from pathlib import Path


# STEP 1: Locate the trained model

BASE_DIR = Path(__file__).resolve().parent

MODEL_PATH = BASE_DIR / "models" / "urgency_model.joblib"


# STEP 2: Load the trained model

model = joblib.load(MODEL_PATH)

print("FoodLoop ML model loaded successfully!")


# STEP 3: Create prediction function

def predict_urgency(
    food_category,
    quantity,
    hours_until_expiry,
    distance_km,
    pickup_hour
):

    # Prepare donation information
    donation = pd.DataFrame([
        {
            "food_category": food_category,
            "quantity": quantity,
            "hours_until_expiry": hours_until_expiry,
            "distance_km": distance_km,
            "pickup_hour": pickup_hour
        }
    ])

    # Predict urgency
    prediction = model.predict(donation)[0]

    # Get class probabilities
    probabilities = model.predict_proba(donation)[0]

    probability_results = dict(
        zip(model.classes_, probabilities)
    )

    return prediction, probability_results


# STEP 4: Test with a new donation

if __name__ == "__main__":

    urgency, probabilities = predict_urgency(
        food_category="cooked_meals",
        quantity=40,
        hours_until_expiry=2.5,
        distance_km=5,
        pickup_hour=14
    )

    print("\nFoodLoop Donation Prediction")
    print("----------------------------")

    print("Predicted urgency:", urgency)

    print("\nPrediction probabilities:")

    for label, probability in probabilities.items():
        print(f"{label}: {probability * 100:.2f}%")
