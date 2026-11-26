"""
Test: Verify all three model artifacts load correctly using REAL model files.
No mocks. No fake models.
"""
import sys
import os
import pytest
from pathlib import Path

# Ensure the ml_service package root is on the path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

# Import after path fix — dotenv is loaded inside model_loader at import time
from app.model_loader import load_all_models, get_model, get_model_status


@pytest.fixture(scope="module", autouse=True)
def loaded_models():
    load_all_models()


def test_all_model_dirs_found():
    from dotenv import load_dotenv
    load_dotenv(Path(__file__).resolve().parent.parent / ".env", override=True)
    base = Path(os.getenv("MODEL_BASE_PATH", "../ml")).resolve()
    assert (base / "diabetes_model").exists(), f"diabetes_model not found under {base}"
    assert (base / "heart_disease_model").exists(), f"heart_disease_model not found under {base}"
    assert (base / "CKD_model").exists(), f"CKD_model not found under {base}"


def test_diabetes_loaded():
    assert get_model("diabetes") is not None, "Diabetes model failed to load"


def test_heart_disease_loaded():
    assert get_model("heart_disease") is not None, "Heart disease model failed to load"


def test_ckd_loaded():
    assert get_model("ckd") is not None, "CKD model failed to load"


def test_models_in_memory():
    status = get_model_status()
    assert status["diabetes"] is True
    assert status["heart_disease"] is True
    assert status["ckd"] is True


def test_health_status_ok():
    status = get_model_status()
    overall = "ok" if all(status.values()) else "degraded"
    assert overall == "ok", f"Health status is degraded: {status}"
