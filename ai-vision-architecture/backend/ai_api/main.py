import os
import sys
import cv2
import logging
import numpy as np
from datetime import datetime
from fastapi import FastAPI, Request, UploadFile, File, Form, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from typing import Optional
import uvicorn

# Add parent directory (backend/) to sys.path for shared imports
backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

# Disable albumentations version check
os.environ['ALBUMENTATIONS_DISABLE_VERSION_CHECK'] = '1'

from config import API_TITLE, API_VERSION, BASE_DIR, UPLOADS_DIR, FRONTEND_URL
from database import execute_query, execute_insert
from services.face_service import face_service
from services.training_service import training_service

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger("ai_api")

app = FastAPI(
    title=f"{API_TITLE} - AI Processing",
    version=API_VERSION,
    description="AI Processing API for Face Detection, Clustering & Training (Port 5001)"
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==========================================
# TRAINING / PROCESSING ENDPOINTS
# ==========================================

@app.post("/processing/start")
async def start_training(
    background_tasks: BackgroundTasks,
    event_id: str = Form(...),
    admin_id: str = Form(...)
):
    """Start the face detection and clustering training process"""
    logger.info(f"Training started for event {event_id} by admin {admin_id}")
    
    training_job_id = execute_insert(
        "INSERT INTO training_jobs (event_id, admin_id, status, progress, started_at) VALUES (%s, %s, %s, %s, %s)",
        (int(event_id), int(admin_id), 'queued', 0, datetime.now())
    )
    
    background_tasks.add_task(training_service.process_training_job, training_job_id, int(event_id))
    
    return {"status": "success", "message": "Training job queued", "job_id": training_job_id}


# ==========================================
# FACE REGISTRATION ENDPOINT
# ==========================================

@app.post("/processing/register-face")
async def register_face(
    event_id: int = Form(...),
    name: str = Form(...),
    email: str = Form(...),
    phone: Optional[str] = Form(None),
    selfie: UploadFile = File(...)
):
    """Register an attendee with biometric data (face embedding extraction)"""
    try:
        contents = await selfie.read()
        nparr = np.frombuffer(contents, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        if img is None:
            raise HTTPException(status_code=400, detail="Invalid image")
        
        if not face_service.load_models():
            raise HTTPException(status_code=500, detail="Models failed to load")
            
        face_record = face_service.get_embedding(img)
        if face_record is None:
            raise HTTPException(status_code=400, detail="No face detected")
        
        embedding = face_record['embedding']

        # Save Embedding
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        safe_name = "".join(x for x in name if x.isalnum())
        filename = f"attendee_{event_id}_{safe_name}_{timestamp}.npy"
        rel_path = os.path.join("embeddings", "attendees", filename)
        full_path = os.path.join(BASE_DIR, rel_path)
        os.makedirs(os.path.dirname(full_path), exist_ok=True)
        np.save(full_path, embedding)

        # DB Insertion
        query = "INSERT INTO attendees (event_id, name, email, phone, face_embedding_path, consent) VALUES (%s, %s, %s, %s, %s, TRUE)"
        attendee_id = execute_insert(query, (event_id, name, email, phone, rel_path))
        
        # Send Registration Email
        try:
            import subprocess
            
            event_res = execute_query("SELECT name FROM events WHERE id = %s", (event_id,))
            event_name = event_res[0]['name'] if event_res else "Event"
            
            login_url = f"{FRONTEND_URL}/attendee/login?email={email}&eventId={event_id}"
            script_path = os.path.join(BASE_DIR, "backend", "attendee_registration_email.js")
            
            subprocess.Popen([
                "node", 
                script_path, 
                email, 
                name, 
                event_name, 
                login_url
            ], cwd=BASE_DIR)
            
        except Exception as e:
            logger.error(f"Failed to trigger registration email: {e}")

        return {"status": "success", "id": attendee_id, "message": "Registered successfully"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Attendee registration failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ==========================================
# FACE RECOGNITION ENDPOINT
# ==========================================

@app.post("/processing/recognize")
async def recognize_face(file: UploadFile = File(...)):
    """Recognize a face from a photo against known clusters"""
    try:
        contents = await file.read()
        nparr = np.frombuffer(contents, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        face_record = face_service.get_embedding(img)
        if face_record is None:
            return {"status": "error", "message": "No face detected in photo"}
            
        embedding = face_record['embedding']
            
        clusters = execute_query("SELECT id, cluster_name, signature FROM clusters WHERE signature IS NOT NULL")
        
        best_match = None
        min_dist = 0.95
        
        for c in clusters:
            sig = np.frombuffer(c['signature'], dtype=np.float32)
            dist = np.linalg.norm(embedding - sig)
            if dist < min_dist:
                min_dist = dist
                best_match = c
                
        if best_match:
            attendee = execute_query("SELECT * FROM attendees WHERE cluster_id = %s", (best_match['id'],))
            return {
                "status": "success", 
                "match": {
                    "cluster_id": best_match['id'],
                    "cluster_name": best_match['cluster_name'],
                    "attendee": attendee[0] if attendee else None
                }
            }
        
        return {"status": "success", "match": None, "message": "No matching identities found"}
        
    except Exception as e:
        logger.error(f"Recognition error: {e}")
        return {"status": "error", "message": str(e)}


# ==========================================
# ROOT / HEALTH CHECK
# ==========================================

@app.get("/")
async def root():
    return {"message": "AI Processing API is running", "version": API_VERSION, "port": 5001}

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Global exception: {str(exc)}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"message": "Internal server error", "detail": str(exc)}
    )

# Mount uploads directory for reading images during processing
class CORSStaticFiles(StaticFiles):
    async def get_response(self, path: str, scope):
        response = await super().get_response(path, scope)
        response.headers["Access-Control-Allow-Origin"] = "*"
        return response

app.mount("/uploads", CORSStaticFiles(directory=UPLOADS_DIR, html=True), name="uploads")

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=5001, reload=True)
