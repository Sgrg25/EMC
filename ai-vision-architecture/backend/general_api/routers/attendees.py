import os
import logging
from datetime import datetime
from fastapi import APIRouter, UploadFile, File, Form, HTTPException, BackgroundTasks
from typing import Optional, List
from fastapi.responses import FileResponse
import zipfile
import uuid

import sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from config import BASE_DIR, FRONTEND_URL
from database import execute_query, execute_insert, execute_update
import numpy as np
import cv2
from general_api.services.face_service import face_service

logger = logging.getLogger("attendees_router")

def _cleanup_temp_file(path: str):
    """Delete a temp file after it has been served."""
    import time
    time.sleep(60)
    try:
        if os.path.exists(path):
            os.remove(path)
    except Exception:
        pass

router = APIRouter(prefix="/attendees", tags=["attendees"])


def _normalize_photo_path(path: Optional[str]) -> Optional[str]:
    if not path:
        return path
    return path.replace("\\", "/")

# ==========================================
# FACE REGISTRATION ENDPOINT
# ==========================================

@router.post("/register-face")
async def register_face(
    event_id: int = Form(...),
    name: str = Form(...),
    email: str = Form(...),
    phone: Optional[str] = Form(None),
    selfie: UploadFile = File(...)
):
    """Register an attendee with biometric data (face embedding stored via pgvector)"""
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
        # L2-normalize embedding for consistent cosine similarity matching
        embedding = embedding / (np.linalg.norm(embedding) + 1e-10)

        # Store embedding directly in PostgreSQL via pgvector
        query = "INSERT INTO attendees (event_id, name, email, phone, face_embedding, consent) VALUES (%s, %s, %s, %s, %s, TRUE) RETURNING id"
        attendee_id = execute_insert(query, (event_id, name, email, phone, embedding))
        
        # Send Registration Email
        try:
            import subprocess
            
            event_res = execute_query("SELECT name FROM events WHERE id = %s", (event_id,))
            event_name = event_res[0]['name'] if event_res else "Event"
            
            login_url = f"{FRONTEND_URL}/attendee/login?email={email}&eventId={event_id}"
            script_path = os.path.join(BASE_DIR, "ai_api", "attendee_registration_email.js")
            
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
        
    attendee = dict(results[0])
    # Remove un-serializable vector columns
    attendee.pop('face_embedding', None)
    attendee.pop('face_embedding_path', None)
    
    return {"status": "success", "attendee": attendee}

@router.get("/{attendee_id}/photos")
async def get_attendee_photos(attendee_id: int, event_id: Optional[int] = None):
    """Get photos for an attendee via face matching (linked cluster)"""
    try:
        attendee = execute_query("SELECT cluster_id FROM attendees WHERE id = %s", (attendee_id,))
        if not attendee:
            raise HTTPException(status_code=404, detail="Attendee not found")
        
        cluster_id = attendee[0].get('cluster_id')
        faces = []
        
        if cluster_id:
            query = """
                SELECT f.id, p.file_path as photo_url, p.storage_type
                FROM faces f 
                JOIN photos p ON f.photo_id = p.id 
                WHERE f.person_cluster_id = %s
            """
            results = execute_query(query, (cluster_id,))
            for row in results:
                faces.append({
                    "id": row["id"],
                    "photo_url": _normalize_photo_path(row["photo_url"]),
                    "storage_type": row.get("storage_type") or "local"
                })
        
        return {"status": "success", "faces": faces, "total": len(faces)}
    except Exception as e:
        logger.error(f"Error fetching attendee photos: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/photos/download-zip")
async def download_attendee_photos_zip(photo_ids: List[int], background_tasks: BackgroundTasks, filename: str = "photos"):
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
    
    background_tasks.add_task(_cleanup_temp_file, zip_path)
    return FileResponse(zip_path, filename=f"{filename}.zip")

@router.post("/{attendee_id}/upload")
async def upload_attendee_photos(
    attendee_id: int,
    event_id: Optional[int] = Form(None),
    files: List[UploadFile] = File(...)
):
    """Upload photos from an attendee"""
    try:
        if event_id is None:
            attendee = execute_query("SELECT event_id FROM attendees WHERE id = %s", (attendee_id,))
            if not attendee:
                raise HTTPException(status_code=404, detail="Attendee not found")
            event_id = attendee[0]['event_id']

        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        folder_name = f"attendee_{attendee_id}_{timestamp}"
        
        upload_job_id = execute_insert(
            "INSERT INTO upload_jobs (event_id, attendee_id, folder_name, status, total_photos, started_at) VALUES (%s, %s, %s, %s, %s, %s) RETURNING id",
            (event_id, attendee_id, folder_name, 'in_progress', len(files), datetime.now())
        ) 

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
                s3_key = f"uploads/{event_id}/{unique_name}"
                
                content = await file.read()
                size = len(content)
                
                from services.s3_service import upload_file_to_s3
                import io
                file_obj = io.BytesIO(content)
                bucket_name = os.environ.get('AWS_S3_BUCKET_NAME', 'photo-cluster-frontend')
                
                success = upload_file_to_s3(file_obj, bucket_name, s3_key, file.content_type)
                if not success:
                    logger.error(f"Failed to upload {file.filename} to S3")
                    failed_count += 1
                    continue
                
                photo_data_batch.append((
                    event_id, 
                    s3_key, 
                    file.filename, 
                    file.content_type or 'image/jpeg', 
                    size, 
                    datetime.now(),
                    attendee_id
                ))
                uploaded_count += 1
            except Exception as e:
                logger.error(f"Failed to save {file.filename}: {e}")
                failed_count += 1
        
        logger.info(photo_data_batch)
        if photo_data_batch:
            from database import execute_many
            execute_many(
                "INSERT INTO photos (event_id, user_id, file_path, storage_type, original_filename, mime_type, file_size, upload_date, attendee_id) VALUES (%s, NULL, %s, 's3', %s, %s, %s, %s, %s)",
                photo_data_batch
            )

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
