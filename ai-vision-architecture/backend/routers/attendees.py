import os
import cv2
import logging
import numpy as np
from datetime import datetime
from PIL import Image
from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from typing import Optional, List

from config import BASE_DIR
from database import execute_query, execute_insert, execute_update
from services.face_service import face_service
from fastapi.responses import FileResponse
import zipfile
import uuid

logger = logging.getLogger("attendees_router")

router = APIRouter(prefix="/attendees", tags=["attendees"])

@router.post("/register")
async def register_attendee(
    event_id: int = Form(...),
    name: str = Form(...),
    email: str = Form(...),
    phone: Optional[str] = Form(None),
    selfie: UploadFile = File(...)
):
    """Register an attendee with biometric data"""
    try:
        contents = await selfie.read()
        nparr = np.frombuffer(contents, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        if img is None: raise HTTPException(status_code=400, detail="Invalid image")
        
        # Using face_service (already modularized)
        if not face_service.load_models():
            raise HTTPException(status_code=500, detail="Models failed to load")
            
        # Simplification: in a full refactor face_service would have specialized methods
        # For now, we perform detection here as in the monolith
        
        # InsightFace expects BGR (which cv2.imdecode returns)
        # Get embedding from face record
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
        
        return {"status": "success", "id": attendee_id, "message": "Registered successfully"}
    except Exception as e:
        logger.error(f"Attendee registration failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/{attendee_id}")
async def get_attendee(attendee_id: int):
    """Get attendee details"""
    attendee = execute_query("SELECT id, name, email FROM attendees WHERE id = %s", (attendee_id,))
    if not attendee:
        raise HTTPException(status_code=404, detail="Attendee not found")
    return {"status": "success", "attendee": attendee[0]}

@router.get("/{attendee_id}/photos")
async def get_attendee_photos(attendee_id: str, event_id: Optional[int] = None):
    """Get photos for an attendee via face matching"""
    # Use the cluster_id link established in training_service
    query = """
        SELECT p.id as photo_id, p.file_path 
        FROM faces f 
        JOIN photos p ON f.photo_id = p.id
        WHERE f.person_cluster_id = (SELECT cluster_id FROM attendees WHERE id = %s)
    """
    matches = execute_query(query, (attendee_id,))
    
    # Format for frontend (AttendeeDashboard.jsx expects faces array with photo_url)
    formatted_faces = []
    for m in matches:
        formatted_faces.append({
            "photo_id": m['photo_id'],
            "photo_url": m['file_path'] # Return the path (e.g. uploads/event_1/...)
        })

    # Fetch attendee name for the dashboard
    attendee = execute_query("SELECT name FROM attendees WHERE id = %s", (attendee_id,))
    attendee_name = attendee[0]['name'] if attendee else "Guest"

    return {
        "status": "success", 
        "faces": formatted_faces, 
        "total": len(formatted_faces),
        "attendee_name": attendee_name
    }

@router.post("/recognize")
async def recognize_attendee(file: UploadFile = File(...)):
    """Recognize attendee from selfie"""
    try:
        # 1. Read uploaded file
        contents = await file.read()
        nparr = np.frombuffer(contents, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        # 2. Get embedding from face record
        face_record = face_service.get_embedding(img)
        if face_record is None:
            return {"status": "error", "message": "No face detected in photo"}
            
        embedding = face_record['embedding']
            
        # 3. Search for matches in clusters
        # Logic: find clusters whose centroids are close to this embedding
        # For simplicity, we can fetch all cluster signatures and compare
        clusters = execute_query("SELECT id, cluster_name, signature FROM clusters WHERE signature IS NOT NULL")
        
        best_match = None
        min_dist = 0.8 # Threshold
        
        for c in clusters:
            sig = np.frombuffer(c['signature'], dtype=np.float32)
            dist = np.linalg.norm(embedding - sig)
            if dist < min_dist:
                min_dist = dist
                best_match = c
                
        if best_match:
            # Check if this cluster is linked to an attendee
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

@router.post("/photos/download-zip")
async def download_attendee_photos_zip(photo_ids: List[int], filename: str = "photos"):
    """Download selected photos as ZIP"""
    zip_path = os.path.join(BASE_DIR, "downloads", f"{filename}_{uuid.uuid4()}.zip")
    os.makedirs(os.path.dirname(zip_path), exist_ok=True)
    
    with zipfile.ZipFile(zip_path, 'w') as zipf:
        for pid in photo_ids:
            photo = execute_query("SELECT file_path FROM photos WHERE id = %s", (pid,))
            if photo:
                full_path = os.path.join(BASE_DIR, photo[0]['file_path'])
                if os.path.exists(full_path):
                    zipf.write(full_path, os.path.basename(full_path))
    
    return FileResponse(zip_path, filename=f"{filename}.zip")
