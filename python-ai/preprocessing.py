"""
Skin Cancer Detector — image preprocessing.

Reproduces the preprocessing used in the original training notebook:
resize to the model's input size, convert to RGB, apply the normalization
scheme (DenseNet preprocessing when the training code used it, otherwise
rescale-to-[0,1]).

The active scheme is controlled by model_metadata.json ("preprocessing")
or the PREPROCESSING env var; the default matches DenseNet-201 training.
"""

import io
import os

import numpy as np

# Exact nine class labels in the model's training-time output order.
# Confirm these against the training notebook's class_indices mapping and
# update if the ordering differs.
CLASS_LABELS = [
    "Actinic Keratosis",
    "Basal Cell Carcinoma",
    "Dermatofibroma",
    "Melanoma",
    "Nevus",
    "Pigmented Benign Keratosis",
    "Seborrheic Keratosis",
    "Squamous Cell Carcinoma",
    "Vascular Lesion",
]

SCALING_MODE = os.environ.get("PREPROCESSING", "densenet").strip().lower()


class InvalidImageError(ValueError):
    """Raised when the uploaded bytes are not a decodable image."""


def preprocess_image(image_bytes: bytes, target_size) -> np.ndarray:
    """
    Convert raw image bytes into a preprocessed batch of shape
    (1, height, width, 3), matching the training pipeline exactly.
    """
    try:
        from PIL import Image
        img = Image.open(io.BytesIO(image_bytes))
    except Exception as exc:
        raise InvalidImageError("The uploaded file is not a valid image.") from exc

    img.load()
    if img.mode != "RGB":
        img = img.convert("RGB")

    img = img.resize((target_size[1], target_size[0]))  # PIL takes (width, height)

    arr = np.asarray(img, dtype=np.float32)

    if SCALING_MODE in ("densenet", "densenet201"):
        from tensorflow.keras.applications.densenet import preprocess_input
        arr = preprocess_input(arr)
    elif SCALING_MODE in ("rescale", "standard"):
        arr = arr / 255.0
    elif SCALING_MODE == "vgg":
        from tensorflow.keras.applications.vgg16 import preprocess_input
        arr = preprocess_input(arr)
    elif SCALING_MODE == "mobilenet":
        from tensorflow.keras.applications.mobilenet import preprocess_input
        arr = preprocess_input(arr)
    elif SCALING_MODE == "efficientnet":
        from tensorflow.keras.applications.efficientnet import preprocess_input
        arr = preprocess_input(arr)
    else:
        raise ValueError(
            f"Unknown PREPROCESSING scheme '{SCALING_MODE}'. "
            "Expected densenet, rescale, vgg, mobilenet, or efficientnet."
        )

    return np.expand_dims(arr, axis=0)
