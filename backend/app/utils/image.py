import base64
import io
import numpy as np
import cv2
from PIL import Image
from fastapi import HTTPException, status


def b64_to_numpy(image_b64: str) -> np.ndarray:
    """Decode a base64 JPEG/PNG string to a BGR numpy array (OpenCV format)."""
    try:
        # Strip data URI prefix if present
        if "," in image_b64:
            image_b64 = image_b64.split(",", 1)[1]
        raw = base64.b64decode(image_b64)
        pil_img = Image.open(io.BytesIO(raw)).convert("RGB")
        return cv2.cvtColor(np.array(pil_img), cv2.COLOR_RGB2BGR)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Invalid image data: {exc}",
        ) from exc


def laplacian_variance(img_bgr: np.ndarray) -> float:
    """Return Laplacian variance — low value means blurry image."""
    gray = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2GRAY)
    return float(cv2.Laplacian(gray, cv2.CV_64F).var())


def resize_for_detection(img_bgr: np.ndarray, max_side: int = 640) -> np.ndarray:
    h, w = img_bgr.shape[:2]
    if max(h, w) <= max_side:
        return img_bgr
    scale = max_side / max(h, w)
    return cv2.resize(img_bgr, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_AREA)
