import os
import cv2
import torch
import numpy as np
import logging
from PIL import Image
from typing import Optional
import torch.nn.functional as F

# Try to import InsightFace
try:
    from insightface.app import FaceAnalysis
    HAS_INSIGHTFACE = True
except ImportError:
    HAS_INSIGHTFACE = False

# Try to import FaceNet fallback
try:
    from facenet_pytorch import MTCNN, InceptionResnetV1
    HAS_FACENET = True
except ImportError:
    HAS_FACENET = False

from general_api.model_manager import get_device

logger = logging.getLogger("face_service")

class FaceService:
    def __init__(self):
        self.face_app = None
        self.using_insightface = False
        self.mtcnn = None
        self.resnet = None
        self.device = None
        self.models_loaded = False

    def load_models(self):
        if self.models_loaded:
            return True
        
        # 1. Try InsightFace
        if HAS_INSIGHTFACE:
            try:
                logger.info("Loading InsightFace...")
                use_gpu = torch.cuda.is_available()
                providers = ['CUDAExecutionProvider', 'CPUExecutionProvider'] if use_gpu else ['CPUExecutionProvider']
                self.face_app = FaceAnalysis(name="buffalo_l", providers=providers)
                self.face_app.prepare(ctx_id=0 if use_gpu else -1, det_size=(640, 640))
                self.using_insightface = True
                self.models_loaded = True
                logger.info("InsightFace loaded successfully.")
                return True
            except Exception as e:
                logger.warning(f"InsightFace failed to load: {e}. Falling back.")
        
        # 2. Try FaceNet fallback
        if HAS_FACENET:
            try:
                logger.info("Loading FaceNet fallback...")
                self.device = get_device()
                self.mtcnn = MTCNN(
                    image_size=160, margin=20, min_face_size=20,
                    thresholds=[0.6, 0.7, 0.7], factor=0.709,
                    post_process=True, device=self.device
                )
                self.resnet = InceptionResnetV1(pretrained="vggface2").eval().to(self.device)
                self.models_loaded = True
                logger.info("FaceNet loaded successfully.")
                return True
            except Exception as e:
                logger.error(f"FaceNet failed to load: {e}")
        
        return False

    def get_all_faces(self, face_image):
        """Detect ALL faces in an image and return a list of face data dicts.
        Each dict contains: embedding, bbox [x,y,w,h], confidence, quality.
        Returns empty list if no faces found.
        """
        if not self.models_loaded:
            self.load_models()
        
        results = []

        if self.using_insightface:
            # InsightFace expects BGR image (OpenCV format)
            img_bgr = face_image
            if hasattr(face_image, 'convert'):
                img_bgr = cv2.cvtColor(np.array(face_image), cv2.COLOR_RGB2BGR)
            elif isinstance(face_image, np.ndarray) and face_image.ndim == 3 and face_image.shape[2] == 3:
                 pass  # Already BGR from cv2.imread
            
            faces = self.face_app.get(img_bgr)
            if not faces:
                return []
            
            for face in faces:
                x1, y1, x2, y2 = face.bbox
                w = x2 - x1
                h = y2 - y1
                
                # Skip tiny detections (likely false positives)
                if w < 20 or h < 20:
                    continue
                
                quality = self.assess_quality(
                    img_bgr[max(0, int(y1)):int(y2), max(0, int(x1)):int(x2)]
                )
                
                results.append({
                    "embedding": face.embedding,
                    "bbox": [int(x1), int(y1), int(w), int(h)],
                    "confidence": float(face.det_score),
                    "quality": quality
                })
            
            return results

        else:
            # FaceNet logic — detect ALL faces
            try:
                img_pil = None
                if isinstance(face_image, np.ndarray):
                    img_rgb = cv2.cvtColor(face_image, cv2.COLOR_BGR2RGB)
                    img_pil = Image.fromarray(img_rgb)
                elif hasattr(face_image, 'convert'):
                    img_pil = face_image.convert('RGB')
                else:
                    return []

                boxes, probs = self.mtcnn.detect(img_pil)
                
                if boxes is None or len(boxes) == 0:
                    return []
                
                # Get aligned face tensors for ALL detected faces
                # When keep_all=True or batch_boxes provided, mtcnn returns list of tensors
                img_array = np.array(img_pil)
                
                for idx in range(len(boxes)):
                    box = boxes[idx]
                    prob = probs[idx]
                    
                    if prob < 0.9:  # Skip low-confidence detections
                        continue
                    
                    x1, y1, x2, y2 = box
                    w = x2 - x1
                    h = y2 - y1
                    
                    if w < 20 or h < 20:
                        continue
                    
                    # Crop and align individual face
                    # Expand slightly for better alignment
                    pad = 20
                    fx1 = max(0, int(x1) - pad)
                    fy1 = max(0, int(y1) - pad)
                    fx2 = min(img_array.shape[1], int(x2) + pad)
                    fy2 = min(img_array.shape[0], int(y2) + pad)
                    
                    face_crop = img_pil.crop((fx1, fy1, fx2, fy2))
                    face_aligned = self.mtcnn(face_crop)
                    
                    if face_aligned is not None:
                        embedding = self.resnet(face_aligned.unsqueeze(0))
                        
                        results.append({
                            "embedding": embedding.detach().cpu().numpy()[0],
                            "bbox": [int(x1), int(y1), int(w), int(h)],
                            "confidence": float(prob),
                            "quality": 0.8
                        })
                
                return results
                
            except Exception as e:
                logger.error(f"FaceNet multi-face detection failed: {e}")
                return []
        
        return []
    
    def get_embedding(self, face_image):
        """Legacy wrapper — returns single best face data dict or None."""
        faces = self.get_all_faces(face_image)
        if not faces:
            return None
        # Return the face with highest confidence
        faces.sort(key=lambda f: f['confidence'], reverse=True)
        return faces[0]

    def assess_quality(self, face_image):
        if hasattr(face_image, 'convert'):
            face_array = np.array(face_image.convert('RGB'))
        else:
            face_array = face_image
        
        height, width = face_array.shape[:2]
        size_score = min(1.0, min(height, width) / 80.0)
        
        gray = cv2.cvtColor(face_array, cv2.COLOR_RGB2GRAY)
        laplacian_var = cv2.Laplacian(gray, cv2.CV_64F).var()
        blur_score = min(1.0, laplacian_var / 500.0)
        
        hist = cv2.calcHist([gray], [0], None, [256], [0, 256])
        hist = hist.flatten() / hist.sum()
        entropy = -np.sum(hist * np.log2(hist + 1e-10))
        lighting_score = min(1.0, entropy / 8.0)
        
        return (size_score * 0.3 + blur_score * 0.4 + lighting_score * 0.3)

# Singleton instance
face_service = FaceService()
