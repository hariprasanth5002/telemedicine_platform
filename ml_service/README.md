# Telemedicine ML Service — Step 1

Standalone FastAPI service that loads the three trained ML pipelines and exposes a health check.

## Prerequisites

- Python 3.11
- The `ml/` model folder (contains `diabetes_model/`, `heart_disease_model/`, `CKD_model/`)

> ⚠️ Models were trained with `scikit-learn==1.6.1`. Do NOT upgrade scikit-learn without retraining or re-exporting the models.

## Setup

```bash
cd ml_service

# Copy env file and set the path to your ml/ folder
copy .env.example .env
# Edit .env — set MODEL_BASE_PATH to point to the ml/ folder

pip install -r requirements.txt
```

## Run

```bash
uvicorn app.main:app --reload --port 8001
```

## Health Check

```
GET http://localhost:8001/health
```

**Response (all models OK):**
```json
{
  "status": "ok",
  "models": {
    "diabetes": true,
    "heart_disease": true,
    "ckd": true
  }
}
```

**Response (if a model fails to load):**
```json
{
  "status": "degraded",
  "models": {
    "diabetes": false,
    "heart_disease": true,
    "ckd": true
  }
}
```

## Run Tests

```bash
cd ml_service
pytest tests/ -v
```

## Architecture Note

This service does NOT access the database.
Future: `React → Spring Boot → Patient Context Builder → Python ML Service`
