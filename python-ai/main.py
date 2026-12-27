"""
Skin Cancer Detector — FastAPI inference service.

Loads the trained .h5 model once at startup and exposes:
  GET  /health   — service + model status and inspected shapes
  POST /predict  — genuine inference on an uploaded image

Run:  uvicorn main:app --host 0.0.0.0 --port 8001
"""

import logging

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

import model
from preprocessing import InvalidImageError

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("skin_cancer_detector")

MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB
ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/jpg", "image/png"}

app = FastAPI(title="Skin Cancer Detector Inference Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # tighten to the Java backend origin in production
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup():
    logger.info("Starting Skin Cancer Detector inference service — loading model once...")
    model.load_model()
    if model.is_ready():
        logger.info("Model ready: %s", model.get_model_info())
    else:
        logger.error("Model NOT ready: %s", model.get_model_error())


@app.get("/health")
def health():
    info = model.get_model_info()
    return {
        "service_status": "running",
        "model_status": "loaded" if model.is_ready() else "unavailable",
        "model_error": model.get_model_error(),
        "model_info": info,
        "framework": "TensorFlow/Keras via FastAPI",
    }


@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    if not model.is_ready():
        raise HTTPException(
            status_code=503,
            detail=model.get_model_error()
            or "The model is not loaded. Check that python-ai/models/skin_cancer_model.h5 exists.",
        )

    if file.content_type and file.content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(status_code=400, detail="Unsupported file type. Use JPG, JPEG, or PNG.")

    image_bytes = await file.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="No image data received.")
    if len(image_bytes) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=400, detail="Image too large. Maximum size is 10 MB.")

    try:
        result = model.predict(image_bytes)
    except InvalidImageError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except RuntimeError as exc:
        logger.exception("Inference failed")
        raise HTTPException(status_code=500, detail=f"Inference failed: {exc}") from exc

    return result
