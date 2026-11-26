from pydantic import BaseModel, Field, field_validator, model_validator
from typing import Any, Optional

class HeartRequest(BaseModel):
    age: float = Field(..., ge=1, le=120, description="Age in years")
    sex: Any = Field("Male", description="Sex: Male/Female or 1/0")
    cp: Any = Field("typical angina", description="Chest pain type")
    trestbps: Optional[float] = Field(None, ge=0, description="Resting blood pressure (mm Hg)")
    chol: float = Field(200.0, ge=0, description="Serum cholesterol (mg/dl)")
    fbs: Optional[Any] = Field(None, description="Fasting blood sugar > 120 mg/dl")
    restecg: Any = Field("normal", description="Resting ECG result")
    thalch: float = Field(140.0, ge=0, description="Maximum heart rate achieved / Pulse")
    exang: Any = Field("False", description="Exercise induced angina")
    oldpeak: float = Field(1.0, description="ST depression induced by exercise")
    slope: Any = Field("flat", description="Slope of peak exercise ST segment")
    ca: int = Field(0, ge=0, le=3, description="Number of major vessels (0-3)")
    thal: Any = Field("normal", description="Thalassemia type")

    @model_validator(mode="before")
    @classmethod
    def handle_aliases_and_fallbacks(cls, data: Any) -> Any:
        if isinstance(data, dict):
            # Alias thalach / pulse / max_heart_rate -> thalch
            if "thalch" not in data or data["thalch"] is None:
                if "thalach" in data and data["thalach"] is not None:
                    data["thalch"] = data["thalach"]
                elif "pulse" in data and data["pulse"] is not None:
                    data["thalch"] = data["pulse"]
                elif "max_heart_rate" in data and data["max_heart_rate"] is not None:
                    data["thalch"] = data["max_heart_rate"]
                else:
                    data["thalch"] = 140.0

            # Alias bloodPressure / bp / resting_bp -> trestbps (do not fabricate if missing)
            if "trestbps" not in data or data["trestbps"] is None:
                if "bloodPressure" in data and data["bloodPressure"] is not None:
                    bp_val = data["bloodPressure"]
                    if isinstance(bp_val, str) and "/" in bp_val:
                        try:
                            data["trestbps"] = float(bp_val.split("/")[0].strip())
                        except Exception:
                            data["trestbps"] = None
                    elif isinstance(bp_val, (int, float)):
                        data["trestbps"] = float(bp_val)
                    else:
                        data["trestbps"] = None
                elif "bp" in data and data["bp"] is not None:
                    try:
                        data["trestbps"] = float(data["bp"])
                    except Exception:
                        data["trestbps"] = None

            # Alias cholesterol -> chol
            if "chol" not in data or data["chol"] is None:
                if "cholesterol" in data and data["cholesterol"] is not None:
                    data["chol"] = float(data["cholesterol"])
                else:
                    data["chol"] = 200.0

            # Alias sugar -> fbs (do not fabricate if missing)
            if "fbs" not in data or data["fbs"] is None:
                if "sugar" in data and data["sugar"] is not None:
                    try:
                        sugar_num = float(data["sugar"])
                        data["fbs"] = "True" if sugar_num > 120 else "False"
                    except Exception:
                        data["fbs"] = None

            # Alias gender -> sex
            if "sex" not in data or data["sex"] is None:
                if "gender" in data and data["gender"] is not None:
                    data["sex"] = data["gender"]
                else:
                    data["sex"] = "Male"

        return data

    @field_validator("sex", mode="before")
    def normalize_sex(cls, v):
        if isinstance(v, (int, float)):
            return "Male" if int(v) == 1 else "Female"
        s = str(v).strip().lower()
        return "Female" if s in ["female", "f", "0"] else "Male"

    @field_validator("cp", mode="before")
    def normalize_cp(cls, v):
        if isinstance(v, (int, float)):
            mapping = {0: "typical angina", 1: "atypical angina", 2: "non-anginal", 3: "asymptomatic"}
            return mapping.get(int(v), "typical angina")
        s = str(v).strip().lower()
        if "atypical" in s:
            return "atypical angina"
        if "non-anginal" in s or "non anginal" in s:
            return "non-anginal"
        if "asymptomatic" in s:
            return "asymptomatic"
        return "typical angina"

    @field_validator("fbs", mode="before")
    def normalize_fbs(cls, v):
        if isinstance(v, bool):
            return "True" if v else "False"
        if isinstance(v, (int, float)):
            return "True" if int(v) > 0 else "False"
        s = str(v).strip().lower()
        return "True" if s in ["true", "1", "yes"] else "False"

    @field_validator("restecg", mode="before")
    def normalize_restecg(cls, v):
        if isinstance(v, (int, float)):
            mapping = {0: "normal", 1: "st-t abnormality", 2: "lv hypertrophy"}
            return mapping.get(int(v), "normal")
        s = str(v).strip().lower()
        if "st-t" in s or "abnormality" in s:
            return "st-t abnormality"
        if "hypertrophy" in s:
            return "lv hypertrophy"
        return "normal"

    @field_validator("exang", mode="before")
    def normalize_exang(cls, v):
        if isinstance(v, bool):
            return "True" if v else "False"
        if isinstance(v, (int, float)):
            return "True" if int(v) > 0 else "False"
        s = str(v).strip().lower()
        return "True" if s in ["true", "1", "yes"] else "False"

    @field_validator("slope", mode="before")
    def normalize_slope(cls, v):
        if isinstance(v, (int, float)):
            mapping = {0: "upsloping", 1: "flat", 2: "downsloping"}
            return mapping.get(int(v), "flat")
        s = str(v).strip().lower()
        if "up" in s:
            return "upsloping"
        if "down" in s:
            return "downsloping"
        return "flat"

    @field_validator("thal", mode="before")
    def normalize_thal(cls, v):
        if isinstance(v, (int, float)):
            mapping = {0: "normal", 1: "normal", 2: "fixed defect", 3: "reversable defect"}
            return mapping.get(int(v), "normal")
        s = str(v).strip().lower()
        if "fixed" in s:
            return "fixed defect"
        if "reversable" in s or "reversible" in s:
            return "reversable defect"
        return "normal"
