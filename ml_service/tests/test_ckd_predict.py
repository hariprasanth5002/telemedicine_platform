"""
Step 3 Tests: CKD Prediction — uses REAL pipeline. No mocks.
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
    "age": 48.0,
    "bp": 80.0,
    "sg": 1.020,
    "al": 1.0,
    "su": 0.0,
    "bgr": 121.0,
    "bu": 36.0,
    "sc": 1.2,
    "sod": 137.0,
    "pot": 4.4,
    "hemo": 15.4,
    "pcv": 44.0,
    "wc": 7800.0,
    "rc": 5.2,
    "rbc": "normal",
    "pc": "normal",
    "pcc": "notpresent",
    "ba": "notpresent",
    "htn": "no",
    "dm": "no",
    "cad": "no",
    "appet": "good",
    "pe": "no",
    "ane": "no",
}


def test_valid_prediction():
    resp = client.post("/predict/ckd", json=VALID_INPUT)
    assert resp.status_code == 200
    data = resp.json()
    assert data["disease"] == "Chronic Kidney Disease"
    assert data["prediction"] in ("No CKD", "CKD")
    assert data["class"] in (0, 1)
    assert data["risk"] in ("LOW", "MEDIUM", "HIGH")


def test_missing_field():
    bad = {k: v for k, v in VALID_INPUT.items() if k != "sc"}
    resp = client.post("/predict/ckd", json=bad)
    assert resp.status_code == 422


def test_invalid_datatype():
    bad = {**VALID_INPUT, "age": "not-a-number"}
    resp = client.post("/predict/ckd", json=bad)
    assert resp.status_code == 422


def test_probability_range():
    resp = client.post("/predict/ckd", json=VALID_INPUT)
    assert resp.status_code == 200
    assert 0.0 <= resp.json()["probability"] <= 1.0


def test_prediction_class():
    resp = client.post("/predict/ckd", json=VALID_INPUT)
    assert resp.status_code == 200
    assert resp.json()["class"] in (0, 1)
