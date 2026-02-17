import os
import uuid
import shutil
import logging
import asyncio
from datetime import datetime
from fastapi import APIRouter, UploadFile, File, Form, HTTPException, BackgroundTasks
from typing import List, Optional

from config import BASE_DIR, UPLOADS_DIR
from database import execute_query, execute_insert, execute_update

logger = logging.getLogger("photos_router")

router = APIRouter(prefix="/photos", tags=["photos"])

@router.post("/upload-folder")
async def upload_folder(
    files: List[UploadFile] = File(...),
    folder_name: str = Form(...),
    event_id: str = Form(...),
    photographer_id: str = Form(...)
):
    """Upload a folder of photos with progress tracking"""
    logger.info(f"Uploading {len(files)} files to folder {folder_name}")
    
    upload_job_id = execute_insert(
        "INSERT INTO upload_jobs (event_id, photographer_id, folder_name, status, total_photos, started_at) VALUES (%s, %s, %s, %s, %s, %s)",
        (int(event_id), int(photographer_id), folder_name, 'in_progress', len(files), datetime.now())
    )

    event_path = os.path.join(UPLOADS_DIR, f"event_{event_id}", folder_name)
    os.makedirs(event_path, exist_ok=True)

    uploaded_count = 0
    failed_count = 0
    results = []

    batch_size = 50
    photo_data_batch = []
    
    for i, file in enumerate(files):
        try:
            ext = os.path.splitext(file.filename)[1].lower()
            if ext not in ['.jpg', '.jpeg', '.png', '.webp']:
                failed_count += 1
                continue

            unique_name = f"{uuid.uuid4()}{ext}"
            file_path = os.path.join(event_path, unique_name)
            relative_path = os.path.relpath(file_path, BASE_DIR)

            with open(file_path, "wb") as buffer:
                shutil.copyfileobj(file.file, buffer)
            
            # Add to batch
            photo_data_batch.append((
                int(event_id), 
                int(photographer_id), 
                relative_path, 
                file.filename, 
                file.content_type or 'image/jpeg', 
                os.path.getsize(file_path), 
                datetime.now()
            ))
            
            uploaded_count += 1
            results.append({"filename": file.filename, "path": relative_path})

            # Process batch if full
            if len(photo_data_batch) >= batch_size:
                from database import execute_many
                execute_many(
                    "INSERT INTO photos (event_id, user_id, file_path, original_filename, mime_type, file_size, upload_date) VALUES (%s, %s, %s, %s, %s, %s, %s)",
                    photo_data_batch
                )
                photo_data_batch = [] # Reset batch
                
                # Update progress
                progress = int(( (uploaded_count + failed_count) / len(files)) * 100)
                execute_update("UPDATE upload_jobs SET photos_processed = %s, photos_uploaded = %s, progress = %s WHERE id = %s", 
                            (uploaded_count + failed_count, uploaded_count, progress, upload_job_id))

        except Exception as e:
            logger.error(f"Upload error for {file.filename}: {e}")
            failed_count += 1
        finally:
            await file.close()

    # Process remaining items in batch
    if photo_data_batch:
        from database import execute_many
        execute_many(
            "INSERT INTO photos (event_id, user_id, file_path, original_filename, mime_type, file_size, upload_date) VALUES (%s, %s, %s, %s, %s, %s, %s)",
            photo_data_batch
        )

    execute_update("UPDATE upload_jobs SET status = 'completed', completed_at = %s WHERE id = %s", (datetime.now(), upload_job_id))
    
    return {"status": "success", "uploaded": uploaded_count, "failed": failed_count, "job_id": upload_job_id}

@router.get("/folders")
async def get_folders(event_id: Optional[int] = None):
    """Get list of photo folders for an event"""
    # Simplified logic based on DB photos grouped by path prefix or similar
    # In the original app, it scans directories or queries upload_jobs
    query = "SELECT DISTINCT folder_name FROM upload_jobs WHERE event_id = %s"
    folders = execute_query(query, (event_id,))
    return folders

@router.get("/folders/{folder_name}/photos")
async def get_folder_photos(folder_name: str, event_id: int):
    """Get all photos in a specific folder for an event"""
    # Simplified: finding photos whose path contains the folder name
    # In production, we'd join with upload_jobs or use a more explicit mapping
    query = "SELECT * FROM photos WHERE event_id = %s AND file_path LIKE %s"
    params = (event_id, f"%%/{folder_name}/%%")
    return execute_query(query, params)
