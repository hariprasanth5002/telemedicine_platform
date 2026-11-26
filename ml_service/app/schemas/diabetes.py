from pydantic import BaseModel, Field
from typing import Literal


class DiabetesRequest(BaseModel):
    Pregnancies: float = Field(..., ge=0, description="Number of times pregnant")
    Glucose: float = Field(..., ge=0, description="Plasma glucose concentration (mg/dL)")
    BloodPressure: float = Field(..., ge=0, description="Diastolic blood pressure (mm Hg)")
    SkinThickness: float = Field(..., ge=0, description="Triceps skin fold thickness (mm)")
    Insulin: float = Field(..., ge=0, description="2-Hour serum insulin (mu U/ml)")
    BMI: float = Field(..., ge=0, description="Body mass index (kg/m^2)")
    DiabetesPedigreeFunction: float = Field(..., ge=0, description="Diabetes pedigree function")
    Age: int = Field(..., ge=1, le=120, description="Age in years")


class DiabetesResponse(BaseModel):
    disease: str
    prediction: str
    class_: int = Field(..., alias="class")
    probability: float
    risk: Literal["LOW", "MEDIUM", "HIGH"]

    model_config = {"populate_by_name": True}
