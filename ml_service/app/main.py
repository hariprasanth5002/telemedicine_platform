import logging
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.model_loader import load_all_models, get_model_status
from app.routers import diabetes, heart, ckd

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting ML service — loading models...")
    load_all_models()
    status = get_model_status()
    logger.info(f"Model load status: {status}")
    yield
    logger.info("ML service shutting down.")


app = FastAPI(
    title="Telemedicine ML Service",
    description="Standalone ML inference service",
    version="2.0.0",
    lifespan=lifespan,
)

@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    logger.error(f"[FASTAPI VALIDATION] Error on {request.url.path}: {exc.errors()}")
    return JSONResponse(
        status_code=422,
        content={"detail": exc.errors(), "message": "Validation error on input features"}
    )

app.include_router(diabetes.router)
app.include_router(heart.router)
app.include_router(ckd.router)


@app.get("/health")
def health_check():
    model_status = get_model_status()
    all_ok = all(model_status.values())
    return {
        "status": "ok" if all_ok else "degraded",
        "models": model_status,
    }
