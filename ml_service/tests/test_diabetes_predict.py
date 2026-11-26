"""
Step 2 Tests: Diabetes Prediction Endpoint — uses REAL pipeline. No mocks.
"""
import sys
import pytest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.model_loader import load_all_models
from fastapi.testclient import TestClient
from app.main import app

# Load models once for the entire test session before any request is made
load_all_models()

client = TestClient(app)

VALID_INPUT = {
    "Pregnancies": 2,
    "Glucose": 140,
    "BloodPressure": 80,
    "SkinThickness": 25,
    "Insulin": 100,
    "BMI": 28.5,
    "DiabetesPedigreeFunction": 0.5,
    "Age": 45,
}


# ── 1. Valid input → successful prediction ────────────────────────────────────
def test_valid_prediction():
    resp = client.post("/predict/diabetes", json=VALID_INPUT)
    assert resp.status_code == 200
    data = resp.json()
    assert data["disease"] == "Diabetes"
    assert data["prediction"] in ("No Diabetes", "Diabetes")
    assert data["class"] in (0, 1)
    assert data["risk"] in ("LOW", "MEDIUM", "HIGH")


# ── 2. Missing required field → 422 validation error ─────────────────────────
def test_missing_field():
    bad = {k: v for k, v in VALID_INPUT.items() if k != "Glucose"}
    resp = client.post("/predict/diabetes", json=bad)
    assert resp.status_code == 422


# ── 3. Invalid datatype → 422 validation error ───────────────────────────────
def test_invalid_datatype():
    bad = {**VALID_INPUT, "Age": "not-a-number"}
    resp = client.post("/predict/diabetes", json=bad)
    assert resp.status_code == 422


# ── 4. Probability is between 0 and 1 ────────────────────────────────────────
def test_probability_range():
    resp = client.post("/predict/diabetes", json=VALID_INPUT)
    assert resp.status_code == 200
    prob = resp.json()["probability"]
    assert 0.0 <= prob <= 1.0


# ── 5. Prediction class is 0 or 1 ────────────────────────────────────────────
def test_prediction_class():
    resp = client.post("/predict/diabetes", json=VALID_INPUT)
    assert resp.status_code == 200
    assert resp.json()["class"] in (0, 1)
