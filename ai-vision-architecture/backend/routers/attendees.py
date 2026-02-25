import os
import cv2
import logging
import numpy as np
from datetime import datetime
from PIL import Image
from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from typing import Optional, List

from config import BASE_DIR, FRONTEND_URL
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
        
        # Send Registration Email
        try:
            import subprocess
            
            # Fetch event name
            event_res = execute_query("SELECT name FROM events WHERE id = %s", (event_id,))
            event_name = event_res[0]['name'] if event_res else "Event"
            
            login_url = f"{FRONTEND_URL}/ZAF/attendee/login?email={email}&eventId={event_id}"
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
    except Exception as e:
        logger.error(f"Attendee registration failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/{attendee_id}")
async def get_attendee_details(attendee_id: int):
    """Get attendee details by ID with event status"""
    query = """
        SELECT a.*, e.status as event_status, e.name as event_name 
        FROM attendees a 
        JOIN events e ON a.event_id = e.id 
        WHERE a.id = %s
    """
    results = execute_query(query, (attendee_id,))
    if not results:
        raise HTTPException(status_code=404, detail="Attendee not found")
    return {"status": "success", "attendee": results[0]}

@router.get("/{attendee_id}/photos")
async def get_attendee_photos(attendee_id: int, event_id: Optional[int] = None):
    """Get photos for an attendee via face matching (linked cluster)"""
    try:
        # 1. Get attendee's cluster_id
        attendee = execute_query("SELECT cluster_id FROM attendees WHERE id = %s", (attendee_id,))
        if not attendee:
            raise HTTPException(status_code=404, detail="Attendee not found")
        
        cluster_id = attendee[0].get('cluster_id')
        faces = []
        
        # 2. If cluster_id exists, fetch matching faces
        if cluster_id:
            query = """
                SELECT f.id, p.file_path as photo_url 
                FROM faces f 
                JOIN photos p ON f.photo_id = p.id 
                WHERE f.person_cluster_id = %s
            """
            # Note: Assuming 'person_cluster_id' is the column name in faces table as seen in clustering.py
            results = execute_query(query, (cluster_id,))
            faces.extend(results)
            
        # 3. Optionally include photos uploaded by this attendee (if desired)
        # query_uploads = "SELECT id, file_path as photo_url FROM photos WHERE attendee_id = %s"
        # uploads = execute_query(query_uploads, (attendee_id,))
        # faces.extend(uploads)
        
        return {"status": "success", "faces": faces, "total": len(faces)}
    except Exception as e:
        logger.error(f"Error fetching attendee photos: {e}")
        raise HTTPException(status_code=500, detail=str(e))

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
        min_dist = 0.95 # Threshold
        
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

@router.post("/{attendee_id}/upload")
async def upload_attendee_photos(
    attendee_id: int,
    event_id: Optional[int] = Form(None),
    files: List[UploadFile] = File(...)
):
    """Upload photos from an attendee"""
    try:
        # 0. If event_id is missing, look it up
        if event_id is None:
            attendee = execute_query("SELECT event_id FROM attendees WHERE id = %s", (attendee_id,))
            if not attendee:
                raise HTTPException(status_code=404, detail="Attendee not found")
            event_id = attendee[0]['event_id']

        # 1. Create Upload Job
        # We use a distinct folder name convention for attendee uploads
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        folder_name = f"attendee_{attendee_id}_{timestamp}"
        
        upload_job_id = execute_insert(
            "INSERT INTO upload_jobs (event_id, attendee_id, folder_name, status, total_photos, started_at) VALUES (%s, %s, %s, %s, %s, %s)",
            (event_id, attendee_id, folder_name, 'in_progress', len(files), datetime.now())
        )

        # 2. Setup Directory
        from config import UPLOADS_DIR
        event_path = os.path.join(UPLOADS_DIR, f"event_{event_id}", "attendee_uploads", folder_name)
        os.makedirs(event_path, exist_ok=True)

        uploaded_count = 0
        failed_count = 0
        photo_data_batch = []
        
        for file in files:
            try:
                ext = os.path.splitext(file.filename)[1].lower()
                if ext not in ['.jpg', '.jpeg', '.png', '.webp']:
                    failed_count += 1
                    continue
                
                unique_name = f"{uuid.uuid4()}{ext}"
                file_path = os.path.join(event_path, unique_name)
                
                # Save file
                with open(file_path, "wb") as buffer:
                    content = await file.read()
                    buffer.write(content)
                
                # Prepare DB record
                relative_path = os.path.relpath(file_path, BASE_DIR)
                size = os.path.getsize(file_path)
                
                photo_data_batch.append((
                    event_id, 
                    relative_path, 
                    file.filename, 
                    file.content_type or 'image/jpeg', 
                    size, 
                    datetime.now(),
                    attendee_id # populate attendee_id column in photos
                ))
                uploaded_count += 1
            except Exception as e:
                logger.error(f"Failed to save {file.filename}: {e}")
                failed_count += 1
        
        # 3. Batch Insert into Photos
        if photo_data_batch:
            from database import execute_many
            # Note: Added attendee_id to the insert columns
            execute_many(
                "INSERT INTO photos (event_id, user_id, file_path, original_filename, mime_type, file_size, upload_date, attendee_id) VALUES (%s, NULL, %s, %s, %s, %s, %s, %s)",
                photo_data_batch
            )

        # 4. Update Job Status
        status = 'completed' if failed_count == 0 else 'completed_with_errors'
        execute_update(
            "UPDATE upload_jobs SET status = %s, progress = 100, photos_processed = %s, photos_uploaded = %s, photos_failed = %s, completed_at = %s WHERE id = %s",
            (status, len(files), uploaded_count, failed_count, datetime.now(), upload_job_id)
        )
        
        return {
            "status": "success", 
            "uploaded": uploaded_count, 
            "failed": failed_count, 
            "job_id": upload_job_id
        }
        
    except Exception as e:
        logger.error(f"Attendee upload failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))
