
# ==========================================
# FOODLOOP - FOOD URGENCY MODEL TRAINING
# ==========================================

import pandas as pd
import joblib

from pathlib import Path

from sklearn.model_selection import train_test_split
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder
from sklearn.pipeline import Pipeline
from sklearn.ensemble import RandomForestClassifier

from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix
)


# STEP 1: Set project paths

BASE_DIR = Path(__file__).resolve().parent

DATA_PATH = BASE_DIR / "data" / "foodloop_donations.csv"

MODEL_DIR = BASE_DIR / "models"

MODEL_PATH = MODEL_DIR / "urgency_model.joblib"


# STEP 2: Load dataset

print("\nLoading FoodLoop dataset...")

data = pd.read_csv(DATA_PATH)

print("Dataset loaded successfully!")
print("Dataset shape:", data.shape)

print("\nFirst five records:")
print(data.head())


# STEP 3: Check required columns

required_columns = [
    "food_category",
    "quantity",
    "hours_until_expiry",
    "distance_km",
    "pickup_hour",
    "urgency_level"
]

missing_columns = [
    col for col in required_columns if col not in data.columns
]

if missing_columns:
    raise ValueError(f"Missing columns: {missing_columns}")

if data[required_columns].isnull().any().any():
    raise ValueError("Dataset contains missing values.")

print("\nDataset validation successful!")


# STEP 4: Separate features and target

X = data[
    [
        "food_category",
        "quantity",
        "hours_until_expiry",
        "distance_km",
        "pickup_hour"
    ]
]

y = data["urgency_level"]


# STEP 5: Split training and testing data

X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.20,
    random_state=42,
    stratify=y
)

print("\nTraining records:", len(X_train))
print("Testing records:", len(X_test))


# STEP 6: Preprocess the data

categorical_features = ["food_category"]

numerical_features = [
    "quantity",
    "hours_until_expiry",
    "distance_km",
    "pickup_hour"
]

preprocessor = ColumnTransformer(
    transformers=[
        (
            "category",
            OneHotEncoder(handle_unknown="ignore"),
            categorical_features
        ),
        (
            "numbers",
            "passthrough",
            numerical_features
        )
    ]
)


# STEP 7: Create Random Forest pipeline

pipeline = Pipeline(
    steps=[
        ("preprocessor", preprocessor),

        ("classifier", RandomForestClassifier(
            n_estimators=100,
            random_state=42
        ))
    ]
)


# STEP 8: Train the model

print("\nTraining FoodLoop model...")

pipeline.fit(X_train, y_train)

print("Model training completed!")


# STEP 9: Evaluate the model

y_pred = pipeline.predict(X_test)

accuracy = accuracy_score(y_test, y_pred)

print("\nModel Accuracy:", round(accuracy * 100, 2), "%")

print("\nClassification Report:")
print(classification_report(y_test, y_pred, zero_division=0))

print("\nConfusion Matrix:")
print(confusion_matrix(
    y_test,
    y_pred,
    labels=["high", "medium", "low"]
))


# STEP 10: Save trained model

MODEL_DIR.mkdir(parents=True, exist_ok=True)

joblib.dump(pipeline, MODEL_PATH)

print("\nModel saved successfully!")
print("Saved location:", MODEL_PATH)
