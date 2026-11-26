import os
import joblib
import logging
from pathlib import Path
from dotenv import load_dotenv

# Load .env from the ml_service root (parent of the app/ package directory)
_env_file = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(_env_file, override=True)

logger = logging.getLogger(__name__)

_models: dict = {}

MODEL_CONFIGS = {
    "diabetes": {
        "dir": "diabetes_model",
        "artifact": "pipeline (1).pkl",
    },
    "heart_disease": {
        "dir": "heart_disease_model",
        "artifact": "pipeline (1).pkl",
    },
    "ckd": {
        "dir": "CKD_model",
        "artifact": "pipeline (1).pkl",
    },
}


def load_all_models() -> None:
    """Load all three ML pipelines into memory at startup."""
    global _models

    # Re-read at call time so the value is always fresh after dotenv loads
    base = Path(os.getenv("MODEL_BASE_PATH", "../ml")).resolve()
    logger.info(f"Loading models from base path: {base}")

    for key, cfg in MODEL_CONFIGS.items():
        artifact_path = base / cfg["dir"] / cfg["artifact"]
        logger.info(f"[{key}] Loading artifact: {artifact_path}")
        try:
            if not artifact_path.exists():
                raise FileNotFoundError(f"Artifact not found: {artifact_path}")
            pipeline = joblib.load(artifact_path)
            _models[key] = pipeline
            logger.info(f"[{key}] Loaded successfully — type: {type(pipeline).__name__}")
        except Exception as e:
            logger.error(f"[{key}] FAILED to load: {e}")
            _models[key] = None


def get_model(key: str):
    return _models.get(key)


def get_model_status() -> dict:
    return {key: (val is not None) for key, val in _models.items()}
