import logging
import pandas as pd
from fastapi import APIRouter, HTTPException

from app.model_loader import get_model
from app.schemas.heart import HeartRequest
from app.schemas.common import CommonMLResponse

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/predict", tags=["Heart Disease"])

FEATURE_ORDER = [
    "age", "sex", "cp", "trestbps", "chol", "fbs",
    "restecg", "thalch", "exang", "oldpeak", "slope", "ca", "thal",
]

def classify_risk(prob_percent: float) -> str:
    if prob_percent >= 70.0:
        return "HIGH"
    elif prob_percent >= 30.0:
        return "MEDIUM"
    return "LOW"

@router.post("/heart", response_model=CommonMLResponse)
def predict_heart(body: HeartRequest):
    pipeline = get_model("heart_disease")
    if pipeline is None:
        logger.error("[ML HEART] Heart Disease model pipeline is not loaded or unavailable.")
        raise HTTPException(status_code=503, detail="Heart Disease model is not available.")

    if body.trestbps is None or body.fbs is None:
        logger.warning(f"[ML HEART] Decision aborted: essential vitals missing (trestbps={body.trestbps}, fbs={body.fbs})")
        raise HTTPException(
            status_code=422,
            detail="Decision cannot be made: essential clinical features (Blood Pressure and Fasting Blood Sugar) are required."
        )

    data = {feat: getattr(body, feat) for feat in FEATURE_ORDER}
    logger.info(f"[ML HEART] Inference input: {data}")
    df = pd.DataFrame([data])

    try:
        if hasattr(pipeline, "named_steps") and "preprocessor" in pipeline.named_steps:
            prep = pipeline.named_steps["preprocessor"]
            clf = pipeline.named_steps[list(pipeline.named_steps.keys())[-1]]
            X_trans = prep.transform(df)
            pred_class = int(clf.predict(X_trans)[0])
            probas = clf.predict_proba(X_trans)[0]
        else:
            pred_class = int(pipeline.predict(df)[0])
            probas = pipeline.predict_proba(df)[0]
        
        pos_prob = float(probas[1])
        prob_percent = round(pos_prob * 100.0, 1)
        confidence = round(float(max(probas)) * 100.0, 1)
        risk = classify_risk(prob_percent)

        logger.info(f"[ML HEART] Success: pred={pred_class}, prob={prob_percent}%, risk={risk}, conf={confidence}%")

    except Exception as e:
        logger.error(f"[ML HEART] Inference failed: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Inference error: {str(e)}")

    return CommonMLResponse(**{
        "disease": "HEART",
        "model": "XGBOOST",
        "prediction": pred_class,
        "probability": prob_percent,
        "risk": risk,
        "confidence": confidence,
        "mlAvailable": True,
    })
