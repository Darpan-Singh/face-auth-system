"""
Face recognition service — DeepFace with ArcFace backend + RetinaFace detection.

All models are pretrained; downloaded automatically on first use.
Embeddings are 512-D, L2-normalised (cosine similarity = dot product).
"""
from __future__ import annotations

import logging
import os
import io
import numpy as np
from functools import lru_cache

import cv2
from PIL import Image

os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "3")
os.environ.setdefault("TF_ENABLE_ONEDNN_OPTS", "0")

from app.core.config import settings
from app.utils.image import b64_to_numpy, laplacian_variance

logger = logging.getLogger(__name__)

# Lazy-import DeepFace to avoid heavy TF import at module load time
def _deepface():
    from deepface import DeepFace  # type: ignore
    return DeepFace


class FaceServiceError(Exception):
    pass

class NoFaceDetectedError(FaceServiceError):
    pass

class LowQualityError(FaceServiceError):
    pass

class LivenessFailedError(FaceServiceError):
    pass


def get_embedding_from_numpy(img_bgr: np.ndarray, check_liveness: bool = False) -> np.ndarray:
    """
    Detect a face in an OpenCV BGR image and return a normalised 512-D ArcFace embedding.
    Raises FaceServiceError subclasses on failure.
    """
    DeepFace = _deepface()

    if check_liveness:
        lap_var = laplacian_variance(img_bgr)
        if lap_var < settings.LIVENESS_MIN_LAPLACIAN_VAR:
            raise LivenessFailedError(
                f"Image too blurry (var={lap_var:.1f}) — possible photo spoof"
            )

    # DeepFace expects RGB
    img_rgb = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2RGB)

    try:
        results = DeepFace.represent(
            img_path=img_rgb,
            model_name="ArcFace",
            detector_backend="retinaface",
            enforce_detection=True,
            align=True,
        )
    except ValueError as e:
        raise NoFaceDetectedError(f"No face detected: {e}") from e
    except Exception as e:
        raise FaceServiceError(f"Face analysis failed: {e}") from e

    if not results:
        raise NoFaceDetectedError("No face found in image")

    # Pick the face with the highest facial area
    best = max(results, key=lambda r: r.get("face_confidence", 0))

    if best.get("face_confidence", 1.0) < settings.LIVENESS_MIN_FACE_SCORE:
        raise LowQualityError(
            f"Face confidence too low ({best.get('face_confidence', 0):.2f})"
        )

    emb = np.array(best["embedding"], dtype=np.float32)
    norm = np.linalg.norm(emb)
    if norm > 0:
        emb = emb / norm
    return emb


def get_embeddings_from_images_b64(images_b64: list[str]) -> list[np.ndarray]:
    """Process a batch of base64 images. Skips frames where detection fails."""
    embeddings: list[np.ndarray] = []
    errors: list[str] = []
    for i, b64 in enumerate(images_b64):
        try:
            img = b64_to_numpy(b64)
            emb = get_embedding_from_numpy(img, check_liveness=False)
            embeddings.append(emb)
        except FaceServiceError as e:
            errors.append(f"Frame {i + 1}: {e}")
    if not embeddings:
        raise FaceServiceError(f"No valid face found. Errors: {'; '.join(errors)}")
    return embeddings


def average_embedding(embeddings: list[np.ndarray]) -> np.ndarray:
    stacked = np.stack(embeddings, axis=0)
    mean = stacked.mean(axis=0)
    norm = np.linalg.norm(mean)
    return (mean / norm if norm > 0 else mean).astype(np.float32)


def cosine_distance(a: np.ndarray, b: np.ndarray) -> float:
    return float(1.0 - np.dot(a, b))


def embeddings_match(
    stored: list[np.ndarray],
    query: np.ndarray,
    threshold: float | None = None,
) -> tuple[bool, float]:
    thr = threshold if threshold is not None else settings.FACE_SIMILARITY_THRESHOLD
    best_dist = min(cosine_distance(s, query) for s in stored)
    return best_dist < thr, best_dist
