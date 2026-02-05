from fastapi import FastAPI, UploadFile, File
import cv2
import torch
import numpy as np
from facenet_pytorch import MTCNN, InceptionResnetV1
from PIL import Image
import pickle
from torchvision import transforms

app = FastAPI(title="Face Recognition API")

from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# -----------------------------
# Load models ONCE at startup
# -----------------------------
with open("face_recognition_model.pkl", "rb") as f:
    svm_model = pickle.load(f)

with open("label_encoder.pkl", "rb") as f:
    label_encoder = pickle.load(f)

device = torch.device("cuda:0" if torch.cuda.is_available() else "cpu")

mtcnn = MTCNN(
    image_size=160,
    margin=20,
    min_face_size=20,
    thresholds=[0.6, 0.7, 0.7],
    factor=0.709,
    post_process=True,
    device=device
)

resnet = InceptionResnetV1(pretrained="vggface2").eval().to(device)

# -----------------------------
# Utility functions
# -----------------------------
# Define the transform for face images
transform = transforms.Compose([
    transforms.Resize((160, 160)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.5, 0.5, 0.5], std=[0.5, 0.5, 0.5])
])

def get_embedding(face):
    # Check if face is already a tensor
    if isinstance(face, torch.Tensor):
        face_tensor = face.to(device)
    else:
        face_tensor = transform(face).to(device)
        
    with torch.no_grad():
        embedding = resnet(face_tensor.unsqueeze(0))
    return embedding.cpu().numpy()


# -----------------------------
# API Endpoint
# -----------------------------
@app.post("/recognize")
async def recognize_face(file: UploadFile = File(...)):
    image_bytes = await file.read()

    # Convert bytes to OpenCV image
    npimg = np.frombuffer(image_bytes, np.uint8)
    frame = cv2.imdecode(npimg, cv2.IMREAD_COLOR)

    if frame is None:
        return {"error": "Invalid image"}

    # Convert to PIL
    rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
    pil_img = Image.fromarray(rgb)

    boxes, probs = mtcnn.detect(pil_img)

    results = []

    if boxes is not None:
        for box, prob in zip(boxes, probs):
            if prob < 0.9:
                continue

            x1, y1, x2, y2 = [int(b) for b in box]
            face = mtcnn(pil_img.crop((x1, y1, x2, y2)))

            if face is None:
                continue

            embedding = get_embedding(face)
            embedding = embedding.reshape(1, -1)
            pred_idx = svm_model.predict(embedding)[0]
            identity = label_encoder.inverse_transform([pred_idx])[0]
            confidence = float(np.max(svm_model.predict_proba(embedding)))


            results.append({
                "identity": identity,
                "confidence": round(confidence, 3),
                "bbox": [x1, y1, x2, y2]
            })

    return {
        "faces_detected": len(results),
        "results": results
    }
