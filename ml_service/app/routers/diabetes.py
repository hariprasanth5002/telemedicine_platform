import logging
import pandas as pd
from fastapi import APIRouter, HTTPException

from app.model_loader import get_model
from app.schemas.diabetes import DiabetesRequest
from app.schemas.common import CommonMLResponse

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/predict", tags=["Diabetes"])

FEATURE_ORDER = [
    "Pregnancies", "Glucose", "BloodPressure", "SkinThickness",
    "Insulin", "BMI", "DiabetesPedigreeFunction", "Age",
]

def classify_risk(prob_percent: float) -> str:
    if prob_percent >= 70.0:
        return "HIGH"
    elif prob_percent >= 30.0:
        return "MEDIUM"
    return "LOW"

@router.post("/diabetes", response_model=CommonMLResponse)
def predict_diabetes(body: DiabetesRequest):
    pipeline = get_model("diabetes")
    if pipeline is None:
        raise HTTPException(status_code=503, detail="Diabetes model is not available.")

    if body.Glucose is None or body.BloodPressure is None:
        raise HTTPException(
            status_code=422,
            detail="Decision cannot be made: essential clinical features (Glucose and Blood Pressure) are required."
        )

    data = {feat: getattr(body, feat) for feat in FEATURE_ORDER}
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
    except Exception as e:
        logger.error(f"Diabetes inference failed: {e}")
        raise HTTPException(status_code=500, detail=f"Inference error: {str(e)}")

    return CommonMLResponse(**{
        "disease": "DIABETES",
        "model": "XGBOOST",
        "prediction": pred_class,
        "probability": prob_percent,
        "risk": classify_risk(prob_percent),
        "confidence": confidence,
        "mlAvailable": True,
    })
