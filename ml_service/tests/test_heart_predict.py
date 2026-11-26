"""
Step 3 Tests: Heart Disease Prediction — uses REAL pipeline. No mocks.
"""
import sys
import pytest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.model_loader import load_all_models
from fastapi.testclient import TestClient
from app.main import app

load_all_models()
client = TestClient(app)

VALID_INPUT = {
    "age": 52,
    "sex": "Male",
    "cp": "typical angina",
    "trestbps": 125.0,
    "chol": 212.0,
    "fbs": "False",
    "restecg": "normal",
    "thalch": 168.0,
    "exang": "False",
    "oldpeak": 1.0,
    "slope": "upsloping",
    "ca": 2,
    "thal": "reversable defect",
}


def test_valid_prediction():
    resp = client.post("/predict/heart", json=VALID_INPUT)
    assert resp.status_code == 200
    data = resp.json()
    assert data["disease"] == "Heart Disease"
    assert data["prediction"] in ("No Heart Disease", "Heart Disease")
    assert data["class"] in (0, 1)
    assert data["risk"] in ("LOW", "MEDIUM", "HIGH")


def test_missing_field():
    bad = {k: v for k, v in VALID_INPUT.items() if k != "thal"}
    resp = client.post("/predict/heart", json=bad)
    assert resp.status_code == 422


def test_invalid_datatype():
    bad = {**VALID_INPUT, "age": "not-a-number"}
    resp = client.post("/predict/heart", json=bad)
    assert resp.status_code == 422


def test_probability_range():
    resp = client.post("/predict/heart", json=VALID_INPUT)
    assert resp.status_code == 200
    assert 0.0 <= resp.json()["probability"] <= 1.0


def test_prediction_class():
    resp = client.post("/predict/heart", json=VALID_INPUT)
    assert resp.status_code == 200
    assert resp.json()["class"] in (0, 1)
