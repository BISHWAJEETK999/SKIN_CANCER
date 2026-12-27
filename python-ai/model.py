"""
Skin Cancer Detector — Python model loading and inference.

Loads the trained Keras .h5 model ONCE at service startup, inspects its
input/output shapes, and runs genuine inference. No simulated outputs.

If the model file or the class mapping is missing, the service starts in a
degraded state and /health reports it — it never fabricates predictions.
"""

import json
import logging
from pathlib import Path

import numpy as np

from preprocessing import preprocess_image, CLASS_LABELS

logger = logging.getLogger("skin_cancer_detector.model")

MODEL_PATH = Path(__file__).resolve().parent / "models" / "skin_cancer_model.h5"
METADATA_PATH = Path(__file__).resolve().parent / "models" / "model_metadata.json"

_model = None
_model_error = None
_model_info = {}


def load_model():
    """Load the .h5 model exactly once. Called at FastAPI startup."""
    global _model, _model_error, _model_info

    if not MODEL_PATH.exists():
        _model_error = (
            f"Model file not found at {MODEL_PATH}. "
            "Place your trained skin_cancer_model.h5 in python-ai/models/."
        )
        logger.error(_model_error)
        return None

    try:
        # Local import so the service can report config errors as HTTP errors
        # instead of crashing at import time when TF is unavailable.
        import tensorflow as tf

        logger.info("Loading model from %s ...", MODEL_PATH)
        _model = tf.keras.models.load_model(MODEL_PATH, compile=False)

        input_shape = _model.input_shape
        output_shape = _model.output_shape
        logger.info("Model loaded. input_shape=%s output_shape=%s", input_shape, output_shape)

        # Verify output layer type: softmax vs logits.
        outputs_logits = True
        try:
            activation = _model.layers[-1].activation.__name__
            outputs_logits = activation not in ("softmax", "sigmoid")
            logger.info("Final layer activation: %s", activation)
        except Exception:
            pass

        _model_info = {
            "input_shape": list(input_shape),
            "output_shape": list(output_shape),
            "num_classes": int(output_shape[-1]),
            "outputs_logits": bool(outputs_logits),
        }

        num_classes = _model_info["num_classes"]
        if num_classes != len(CLASS_LABELS):
            logger.warning(
                "Model outputs %d classes but %d labels are configured. "
                "Update CLASS_LABELS to match the training class_indices order.",
                num_classes,
                len(CLASS_LABELS),
            )

        _load_metadata()
        return _model

    except Exception as exc:  # pragma: no cover - depends on local model file
        _model_error = f"Failed to load model: {exc}"
        logger.exception(_model_error)
        return None


def _load_metadata():
    """
    Optional model_metadata.json (written from the training notebook) can
    override the default class label order:

        { "class_labels": ["actinic keratosis", ...],
          "input_size": [224, 224],
          "preprocessing": "densenet" }
    """
    if not METADATA_PATH.exists():
        return
    try:
        meta = json.loads(METADATA_PATH.read_text())
        labels = meta.get("class_labels")
        if labels and len(labels) == _model_info.get("num_classes"):
            CLASS_LABELS[:] = labels
            logger.info("Class labels loaded from model_metadata.json")
    except Exception:
        logger.warning("model_metadata.json exists but could not be parsed; using defaults.")


def is_ready():
    return _model is not None


def get_model_error():
    return _model_error


def get_model_info():
    return _model_info


def predict(image_bytes: bytes) -> dict:
    """
    Run genuine inference on an uploaded image.

    Returns a dict with predicted_class, confidence_score,
    all_class_probabilities and prediction_status.
    """
    if _model is None:
        raise RuntimeError(_model_error or "Model is not loaded.")

    input_shape = _model.input_shape
    target_size = (int(input_shape[1]), int(input_shape[2]))  # (height, width)

    x = preprocess_image(image_bytes, target_size)

    raw = _model.predict(x, verbose=0)

    scores = np.asarray(raw)
    if scores.ndim == 2 and scores.shape[0] == 1:
        scores = scores[0]

    # If the model outputs logits, convert to probabilities; if it already
    # outputs probabilities, keep them exactly as-is.
    if _model_info.get("outputs_logits"):
        scores = _softmax(scores)

    total = float(np.sum(scores))
    if not np.isfinite(scores).all() or total <= 0:
        raise RuntimeError("Model produced an invalid output vector.")

    probabilities = (scores / total).astype(float)
    top_index = int(np.argmax(probabilities))

    labels = list(CLASS_LABELS)
    if top_index >= len(labels):
        raise RuntimeError(
            f"Model predicted class index {top_index} but only {len(labels)} labels are configured."
        )

    return {
        "predicted_class": labels[top_index],
        "confidence_score": round(float(probabilities[top_index]), 6),
        "all_class_probabilities": {
            labels[i]: round(float(probabilities[i]), 6)
            for i in range(min(len(labels), len(probabilities)))
        },
        "prediction_status": "success",
    }


def _softmax(x: np.ndarray) -> np.ndarray:
    e = x - np.max(x)
    return np.exp(e) / np.sum(e)
