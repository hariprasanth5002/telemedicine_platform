from pydantic import BaseModel, Field
from typing import Literal, Union, Any

class CommonMLResponse(BaseModel):
    disease: str
    model: str
    prediction: int
    probability: float
    risk: Literal["LOW", "MEDIUM", "HIGH"]
    confidence: float
    mlAvailable: bool = True

    model_config = {"populate_by_name": True}
