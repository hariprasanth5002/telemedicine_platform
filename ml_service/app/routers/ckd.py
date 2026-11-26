import logging
import pandas as pd
from fastapi import APIRouter, HTTPException

from app.model_loader import get_model
from app.schemas.ckd import CKDRequest
from app.schemas.common import CommonMLResponse

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/predict", tags=["CKD"])

FEATURE_ORDER = [
    "age", "bp", "sg", "al", "su", "bgr", "bu", "sc",
    "sod", "pot", "hemo", "pcv", "wc", "rc",
    "rbc", "pc", "pcc", "ba", "htn", "dm", "cad", "appet", "pe", "ane",
]

def classify_risk(prob_percent: float) -> str:
    if prob_percent >= 70.0:
        return "HIGH"
    elif prob_percent >= 30.0:
        return "MEDIUM"
    return "LOW"

@router.post("/ckd", response_model=CommonMLResponse)
def predict_ckd(body: CKDRequest):
    pipeline = get_model("ckd")
    if pipeline is None:
        raise HTTPException(status_code=503, detail="CKD model is not available.")

    if body.bp is None or body.bgr is None:
        raise HTTPException(
            status_code=422,
            detail="Decision cannot be made: essential clinical features (Blood Pressure and Blood Glucose) are required."
        )

    data = {feat: getattr(body, feat) for feat in FEATURE_ORDER}
    df = pd.DataFrame([data])

    try:
        pred_class = int(pipeline.predict(df)[0])
        probas = pipeline.predict_proba(df)[0]
        pos_prob = float(probas[1])
        prob_percent = round(pos_prob * 100.0, 1)
        confidence = round(float(max(probas)) * 100.0, 1)
    except Exception as e:
        logger.error(f"CKD inference failed: {e}")
        raise HTTPException(status_code=500, detail=f"Inference error: {str(e)}")

    return CommonMLResponse(**{
        "disease": "CKD",
        "model": "RANDOM_FOREST",
        "prediction": pred_class,
        "probability": prob_percent,
        "risk": classify_risk(prob_percent),
        "confidence": confidence,
        "mlAvailable": True,
    })
