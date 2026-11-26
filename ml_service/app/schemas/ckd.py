from pydantic import BaseModel, Field
from typing import Literal


class CKDRequest(BaseModel):
    age: float = Field(..., ge=0, le=120, description="Patient age (years)")
    bp: float = Field(..., ge=0, description="Blood pressure (mmHg)")
    sg: float = Field(..., description="Urine specific gravity")
    al: float = Field(..., ge=0, description="Urine albumin (ordinal level)")
    su: float = Field(..., ge=0, description="Urine sugar (ordinal level)")
    bgr: float = Field(..., ge=0, description="Blood glucose random (mg/dL)")
    bu: float = Field(..., ge=0, description="Blood urea (mg/dL)")
    sc: float = Field(..., ge=0, description="Serum creatinine (mg/dL)")
    sod: float = Field(..., description="Serum sodium (mEq/L)")
    pot: float = Field(..., description="Serum potassium (mEq/L)")
    hemo: float = Field(..., ge=0, description="Hemoglobin (g/dL)")
    pcv: float = Field(..., ge=0, description="Packed cell volume (%)")
    wc: float = Field(..., ge=0, description="White blood cell count (cells/cubic mm)")
    rc: float = Field(..., ge=0, description="Red blood cell count (million/cubic mm)")
    rbc: Literal["normal", "abnormal"] = Field(..., description="Red blood cells in urine")
    pc: Literal["normal", "abnormal"] = Field(..., description="Pus cell appearance")
    pcc: Literal["notpresent", "present"] = Field(..., description="Pus cell clumps")
    ba: Literal["notpresent", "present"] = Field(..., description="Bacteria in urine")
    htn: Literal["yes", "no"] = Field(..., description="Hypertension status")
    dm: Literal["yes", "no"] = Field(..., description="Diabetes mellitus status")
    cad: Literal["yes", "no"] = Field(..., description="Coronary artery disease status")
    appet: Literal["good", "poor"] = Field(..., description="Appetite status")
    pe: Literal["yes", "no"] = Field(..., description="Pedal edema status")
    ane: Literal["yes", "no"] = Field(..., description="Anemia status")


class CKDResponse(BaseModel):
    disease: str
    prediction: str
    class_: int = Field(..., alias="class")
    probability: float
    risk: Literal["LOW", "MEDIUM", "HIGH"]

    model_config = {"populate_by_name": True}
