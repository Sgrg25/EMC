

import cv2
import logging
import numpy as np
from PIL import Image
from typing import Dict, List, Optional, Tuple, Any

logger = logging.getLogger("face_service_v2")

# ---------------------------------------------------------------------------
# Tunable thresholds — change here, nowhere else
# ---------------------------------------------------------------------------
DET_CONFIDENCE_MIN   = 0.50   # InsightFace det_score gate — lowered to catch group/distance faces
FACE_SIZE_MIN_PX     = 40     # min face size — lowered for group photos with distant faces
BLUR_VARIANCE_MIN    = 30.0   # Laplacian variance — relaxed for slightly soft faces
FACE_ANGLE_MAX_DEG   = 55.0   # yaw/pitch degrees — allow 3/4 profile faces in candid shots
BRIGHTNESS_MIN       = 40.0   # mean pixel value 0-255 (new)
BRIGHTNESS_MAX       = 230.0  # mean pixel value 0-255 (new)
ASPECT_RATIO_MAX     = 3.0    # h/w or w/h, rejects non-face crops (new)
DEDUP_SIM_THRESHOLD  = 0.95   # cosine sim above which a face is a duplicate
MAX_FACES_PER_IMAGE  = 8      # hard cap per photo


class FaceServiceV2:
    def __init__(self):
        self._app = None           # InsightFace FaceAnalysis
        self._backend = None       # "insightface" | "facenet" | None
        self._device = None
        self._mtcnn = None
        self._resnet = None
        self.models_loaded = False

    # ------------------------------------------------------------------
    # Model loading
    # ------------------------------------------------------------------

    def load_models(self) -> bool:
        if self.models_loaded:
            return True
        try:
            return self._load_insightface()
        except Exception as e:
            logger.warning(f"InsightFace unavailable ({e}), trying FaceNet...")
            try:
                return self._load_facenet()
            except Exception as e2:
                logger.error(f"No face model available: {e2}")
                return False

    def _load_insightface(self) -> bool:
        import torch
        from insightface.app import FaceAnalysis
        providers = (
            ["CUDAExecutionProvider", "CPUExecutionProvider"]
            if __import__("torch").cuda.is_available()
            else ["CPUExecutionProvider"]
        )
        self._app = FaceAnalysis(name="buffalo_l", providers=providers)
        self._app.prepare(ctx_id=0 if "CUDA" in providers[0] else -1, det_size=(640, 640))
        self._backend = "insightface"
        self.models_loaded = True
        logger.info("InsightFace buffalo_l loaded")
        return True

    def _load_facenet(self) -> bool:
        import torch
        from facenet_pytorch import MTCNN, InceptionResnetV1
        self._device = torch.device("cuda" if __import__("torch").cuda.is_available() else "cpu")
        self._mtcnn = MTCNN(
            image_size=160, margin=20, min_face_size=40,
            thresholds=[0.6, 0.7, 0.8], factor=0.709,
            post_process=True, keep_all=True, device=self._device,
        )
        self._resnet = InceptionResnetV1(pretrained="vggface2").eval().to(self._device)
        self._backend = "facenet"
        self.models_loaded = True
        logger.info("FaceNet (MTCNN + InceptionResnetV1) loaded")
        return True

    # ------------------------------------------------------------------
    # Public API — same shape as original face_service
    # ------------------------------------------------------------------

    def get_all_faces(self, image: np.ndarray) -> List[Dict[str, Any]]:
        """
        Detect all VALID faces in a BGR image.
        Returns list of dicts: {embedding, bbox, confidence, quality, angle}.
        Empty list if no valid faces found.
        """
        if not self.models_loaded:
            self.load_models()
        if self._backend == "insightface":
            raw = self._detect_insightface(image)
        elif self._backend == "facenet":
            raw = self._detect_facenet(image)
        else:
            return []

        # Quality gate — order matters, cheapest checks first
        valid = []
        for face in raw:
            reason = self._quality_reject_reason(face, image)
            if reason:
                logger.debug(f"Rejected face bbox={face.get('bbox')} reason={reason}")
            else:
                valid.append(face)

        # Dedup within the same image
        valid = self._dedup_within_image(valid)

        # Cap per image
        valid = sorted(valid, key=lambda f: f["quality"], reverse=True)[:MAX_FACES_PER_IMAGE]
        return valid

    def get_embedding(self, image: np.ndarray) -> Optional[Dict[str, Any]]:
        """Legacy single-face wrapper — returns best face or None."""
        faces = self.get_all_faces(image)
        if not faces:
            return None
        return max(faces, key=lambda f: f["confidence"])

    # ------------------------------------------------------------------
    # Backend-specific detection (raw, before quality gate)
    # ------------------------------------------------------------------

    def _detect_insightface(self, bgr: np.ndarray) -> List[Dict]:
        faces = self._app.get(bgr)
        results = []
        for f in faces:
            x1, y1, x2, y2 = f.bbox.astype(int)
            w, h = x2 - x1, y2 - y1
            crop = bgr[max(0, y1):y2, max(0, x1):x2]
            emb = f.embedding
            if emb is None:
                continue
            emb = emb / (np.linalg.norm(emb) + 1e-10)

            # Extract yaw/pitch/roll if available
            angle = self._insightface_angle(f)

            results.append({
                "embedding": emb.astype(np.float32),
                "bbox": [int(x1), int(y1), int(w), int(h)],
                "confidence": float(f.det_score),
                "quality": self._assess_quality(crop),
                "angle": angle,
                "crop": crop,
            })
        return results

    def _detect_facenet(self, bgr: np.ndarray) -> List[Dict]:
        import torch
        rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
        pil = Image.fromarray(rgb)
        boxes, probs, points = self._mtcnn.detect(pil, landmarks=True)
        if boxes is None:
            return []

        results = []
        arr = np.array(pil)
        h_img, w_img = arr.shape[:2]
        for box, prob, kps in zip(boxes, probs, points or [None] * len(boxes)):
            if prob is None or prob < DET_CONFIDENCE_MIN:
                continue
            x1, y1, x2, y2 = [int(v) for v in box]
            w, h = x2 - x1, y2 - y1
            crop_rgb = arr[max(0, y1):y2, max(0, x1):x2]
            crop_bgr = cv2.cvtColor(crop_rgb, cv2.COLOR_RGB2BGR) if crop_rgb.size else None

            # Embedding
            pad = 20
            fx1 = max(0, x1 - pad); fy1 = max(0, y1 - pad)
            fx2 = min(w_img, x2 + pad); fy2 = min(h_img, y2 + pad)
            face_crop = arr[fy1:fy2, fx1:fx2]
            if face_crop.size == 0:
                continue
            face_pil = Image.fromarray(face_crop).resize((160, 160), Image.BILINEAR)
            tensor = torch.FloatTensor(np.array(face_pil).transpose(2, 0, 1)).unsqueeze(0)
            tensor = (tensor - 127.5) / 128.0
            with torch.no_grad():
                emb = self._resnet(tensor.to(self._device)).detach().cpu().numpy()[0]
            emb = emb / (np.linalg.norm(emb) + 1e-10)

            angle = self._landmark_angle(kps) if kps is not None else {"yaw": 0, "pitch": 0, "roll": 0}

            results.append({
                "embedding": emb.astype(np.float32),
                "bbox": [x1, y1, w, h],
                "confidence": float(prob),
                "quality": self._assess_quality(crop_bgr) if crop_bgr is not None else 0.0,
                "angle": angle,
                "crop": crop_bgr,
            })
        return results

    # ------------------------------------------------------------------
    # Quality gate — returns rejection reason string or None if valid
    # ------------------------------------------------------------------

    def _quality_reject_reason(self, face: Dict, bgr: np.ndarray) -> Optional[str]:
        # 1. Confidence
        if face["confidence"] < DET_CONFIDENCE_MIN:
            return f"low_confidence({face['confidence']:.2f})"

        # 2. Size
        _, _, w, h = face["bbox"]
        if w < FACE_SIZE_MIN_PX or h < FACE_SIZE_MIN_PX:
            return f"too_small({w}x{h})"

        # 3. Aspect ratio — rejects feet, hands, narrow background blobs
        ratio = max(w, h) / (min(w, h) + 1e-5)
        if ratio > ASPECT_RATIO_MAX:
            return f"bad_aspect({ratio:.1f})"

        # 4. Partially outside frame
        x, y = face["bbox"][:2]
        img_h, img_w = bgr.shape[:2]
        if x < 0 or y < 0 or (x + w) > img_w or (y + h) > img_h:
            return "outside_frame"

        # 5. Blur
        crop = face.get("crop")
        if crop is not None and crop.size > 0:
            blur = self._laplacian_variance(crop)
            if blur < BLUR_VARIANCE_MIN:
                return f"blurry({blur:.1f})"

            # 6. Brightness
            mean_brightness = float(np.mean(cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY)))
            if mean_brightness < BRIGHTNESS_MIN:
                return f"too_dark({mean_brightness:.1f})"
            if mean_brightness > BRIGHTNESS_MAX:
                return f"too_bright({mean_brightness:.1f})"

            # 7. Cartoon / non-face detection
            if self._is_cartoon_or_non_face(crop):
                return "cartoon_or_non_face"

        # 8. Face angle
        angle = face.get("angle", {})
        yaw   = abs(angle.get("yaw",   0))
        pitch = abs(angle.get("pitch", 0))
        roll  = abs(angle.get("roll",  0))
        if yaw > FACE_ANGLE_MAX_DEG or pitch > FACE_ANGLE_MAX_DEG:
            return f"bad_angle(yaw={yaw:.0f} pitch={pitch:.0f})"

        return None  # passed all checks

    def _is_cartoon_or_non_face(self, crop_bgr: np.ndarray) -> bool:
        """
        Heuristic cartoon/non-face detector.
        Real faces have rich edge patterns and non-uniform color.
        Cartoons / feet / objects tend to fail one or both.
        """
        if crop_bgr is None or crop_bgr.size == 0:
            return False

        gray = cv2.cvtColor(crop_bgr, cv2.COLOR_BGR2GRAY)

        # Edge density — cartoons have very sparse or very regular edges
        edges = cv2.Canny(gray, 50, 150)
        edge_density = float(np.sum(edges > 0)) / max(edges.size, 1)
        if edge_density < 0.02 or edge_density > 0.50:
            return True  # too smooth (solid object) or too noisy

        # Color variance — cartoons / feet lack skin-tone complexity
        hsv = cv2.cvtColor(crop_bgr, cv2.COLOR_BGR2HSV)
        sat_std = float(np.std(hsv[:, :, 1]))
        if sat_std < 8.0:
            return True  # near-uniform saturation → non-human

        # Skin-tone pixel fraction
        # Hue 0-25 & 340-360, Sat 20-200, Val 70-255
        lower1 = np.array([0,   20, 70],  dtype=np.uint8)
        upper1 = np.array([25, 200, 255], dtype=np.uint8)
        lower2 = np.array([170, 20, 70],  dtype=np.uint8)
        upper2 = np.array([180, 200, 255], dtype=np.uint8)
        mask = cv2.bitwise_or(
            cv2.inRange(hsv, lower1, upper1),
            cv2.inRange(hsv, lower2, upper2),
        )
        skin_fraction = float(np.sum(mask > 0)) / max(mask.size, 1)
        if skin_fraction < 0.08:
            return True  # less than 8% skin pixels → not a face

        return False

    # ------------------------------------------------------------------
    # Deduplication within a single image
    # ------------------------------------------------------------------

    def _dedup_within_image(self, faces: List[Dict]) -> List[Dict]:
        """Remove near-duplicate detections of the same face in one image."""
        if len(faces) <= 1:
            return faces
        kept = []
        for face in sorted(faces, key=lambda f: f["quality"], reverse=True):
            emb = face["embedding"]
            is_dup = any(
                float(np.dot(emb, k["embedding"])) > DEDUP_SIM_THRESHOLD
                for k in kept
            )
            if not is_dup:
                kept.append(face)
        return kept

    # ------------------------------------------------------------------
    # Angle helpers
    # ------------------------------------------------------------------

    @staticmethod
    def _insightface_angle(face) -> Dict[str, float]:
        """Extract yaw/pitch/roll from InsightFace face object."""
        if hasattr(face, "pose") and face.pose is not None:
            pose = face.pose
            if len(pose) >= 3:
                return {"pitch": float(pose[0]), "yaw": float(pose[1]), "roll": float(pose[2])}
        return {"yaw": 0.0, "pitch": 0.0, "roll": 0.0}

    @staticmethod
    def _landmark_angle(kps) -> Dict[str, float]:
        """
        Estimate yaw from 5-point landmarks [left_eye, right_eye, nose, mouth_l, mouth_r].
        Simple heuristic: eye horizontal gap vs face width → yaw proxy.
        """
        if kps is None or len(kps) < 5:
            return {"yaw": 0.0, "pitch": 0.0, "roll": 0.0}
        kps = np.array(kps)
        left_eye, right_eye = kps[0], kps[1]
        nose = kps[2]

        eye_center_x = (left_eye[0] + right_eye[0]) / 2
        eye_span = abs(right_eye[0] - left_eye[0])
        # Yaw proxy: nose offset from eye center relative to eye span
        yaw = ((nose[0] - eye_center_x) / (eye_span + 1e-5)) * 45.0
        # Roll: eye tilt
        dy = right_eye[1] - left_eye[1]
        dx = right_eye[0] - left_eye[0] + 1e-5
        roll = float(np.degrees(np.arctan2(dy, dx)))

        return {"yaw": float(yaw), "pitch": 0.0, "roll": roll}

    # ------------------------------------------------------------------
    # Quality / blur helpers
    # ------------------------------------------------------------------

    @staticmethod
    def _laplacian_variance(crop: np.ndarray) -> float:
        if crop is None or crop.size == 0:
            return 0.0
        gray = cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY) if crop.ndim == 3 else crop
        return float(cv2.Laplacian(gray, cv2.CV_64F).var())

    @staticmethod
    def _assess_quality(crop: Optional[np.ndarray]) -> float:
        """0.0–1.0 quality score combining size, sharpness, lighting."""
        if crop is None or crop.size == 0:
            return 0.0
        h, w = crop.shape[:2]
        size_score = min(1.0, min(h, w) / 120.0)

        gray = cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY) if crop.ndim == 3 else crop
        blur_score = min(1.0, float(cv2.Laplacian(gray, cv2.CV_64F).var()) / 500.0)

        hist = cv2.calcHist([gray], [0], None, [256], [0, 256]).flatten()
        hist /= hist.sum() + 1e-10
        entropy = float(-np.sum(hist * np.log2(hist + 1e-10)))
        lighting_score = min(1.0, entropy / 7.5)

        return size_score * 0.25 + blur_score * 0.50 + lighting_score * 0.25


# Singleton
face_service = FaceServiceV2()