import logging
from datetime import datetime
from fastapi import APIRouter, HTTPException, Form, BackgroundTasks
from typing import Optional, List

from database import execute_query, execute_insert, execute_update
from fastapi.responses import FileResponse
import zipfile
import os
import uuid
from config import BASE_DIR
from services.training_service import training_service

logger = logging.getLogger("clustering_router")

router = APIRouter(prefix="/clustering", tags=["clustering"])

@router.get("/metrics")
async def get_metrics(event_id: Optional[int] = None):
    """Get training metrics and status"""
    metrics = {
        "total_photos": 0,
        "total_faces": 0,
        "unique_identities": 0,
        "attendee_count": 0,
        "training_in_progress": False,
        "completion_status": "0%"
    }

    if event_id:
        # 1. Get Training Status
        job = execute_query("SELECT * FROM training_jobs WHERE event_id = %s ORDER BY started_at DESC LIMIT 1", (event_id,))
        if job:
            metrics["training_in_progress"] = job[0]['status'] in ['queued', 'processing', 'in_progress']
            metrics["completion_status"] = f"{job[0]['progress']}%"

        # 2. Get Real-time Counts
        # Total Photos
        photo_count = execute_query("SELECT COUNT(*) as count FROM photos WHERE event_id = %s", (event_id,))
        metrics["total_photos"] = photo_count[0]['count'] if photo_count else 0

        # Total Faces
        face_count = execute_query("SELECT COUNT(*) as count FROM faces f JOIN photos p ON f.photo_id = p.id WHERE p.event_id = %s", (event_id,))
        metrics["total_faces"] = face_count[0]['count'] if face_count else 0

        # Unique Identities (Clusters)
        cluster_count = execute_query("SELECT COUNT(*) as count FROM people_clusters WHERE event_id = %s", (event_id,))
        metrics["unique_identities"] = cluster_count[0]['count'] if cluster_count else 0
        
        # Attendee Count
        attendee_count = execute_query("SELECT COUNT(*) as count FROM attendees WHERE event_id = %s", (event_id,))
        metrics["attendee_count"] = attendee_count[0]['count'] if attendee_count else 0

        return metrics
    
    return training_service.metrics

@router.get("/active")
async def get_active_jobs():
    """Get list of active training jobs"""
    query = "SELECT * FROM training_jobs WHERE status IN ('queued', 'processing', 'in_progress')"
    return execute_query(query)

@router.get("/clusters/{cluster_id}/download-zip")
async def download_cluster_zip(cluster_id: int):
    """Download all photos in a cluster as ZIP"""
    zip_path = os.path.join(BASE_DIR, "downloads", f"cluster_{cluster_id}_{uuid.uuid4()}.zip")
    os.makedirs(os.path.dirname(zip_path), exist_ok=True)
    
    # Get photos in cluster
    query = "SELECT p.file_path FROM photos p JOIN faces f ON p.id = f.photo_id WHERE f.cluster_id = %s"
    photos = execute_query(query, (cluster_id,))
    
    with zipfile.ZipFile(zip_path, 'w') as zipf:
        for photo in photos:
            full_path = os.path.join(BASE_DIR, photo['file_path'])
            if os.path.exists(full_path):
                zipf.write(full_path, os.path.basename(full_path))
                
    return FileResponse(zip_path, filename=f"cluster_{cluster_id}.zip")

@router.post("/start")
async def start_training(
    background_tasks: BackgroundTasks,
    event_id: str = Form(...),
    admin_id: str = Form(...)
):
    """Start the face detection and clustering training process"""
    logger.info(f"Training started for event {event_id} by admin {admin_id}")
    
    # Create training job
    training_job_id = execute_insert(
        "INSERT INTO training_jobs (event_id, admin_id, status, progress, started_at) VALUES (%s, %s, %s, %s, %s)",
        (int(event_id), int(admin_id), 'queued', 0, datetime.now())
    )
    
    background_tasks.add_task(training_service.process_training_job, training_job_id, int(event_id))
    
    return {"status": "success", "message": "Training job queued", "job_id": training_job_id}

@router.get("/clusters/{event_id}")
async def get_clusters(event_id: int):
    """Get all face clusters for an event"""
    query = """
    SELECT 
        pc.*, 
        (SELECT COUNT(*) FROM faces WHERE person_cluster_id = pc.id) as face_count,
        p.file_path as thumbnail_path,
        f.x, f.y, f.width, f.height
    FROM people_clusters pc
    LEFT JOIN photos p ON pc.thumbnail_photo_id = p.id
    LEFT JOIN faces f ON f.photo_id = pc.thumbnail_photo_id AND f.person_cluster_id = pc.id
    WHERE pc.event_id = %s
    """
    results = execute_query(query, (event_id,))
    
    # Format for frontend
    clusters = []
    if results:
        for row in results:
            cluster = {
                "id": row['id'],
                "name": row['cluster_name'],
                "total_faces": row['face_count'],
                "sample_faces": []
            }
            
            if row['thumbnail_path']:
                # Ensure bbox values are present (default to full image or safe if null)
                x, y, w, h = row['x'], row['y'], row['width'], row['height']
                if x is None: x, y, w, h = 0, 0, 0, 0 # Should allow frontend fallback
                
                cluster['sample_faces'].append({
                    "photo_url": row['thumbnail_path'],
                    "bbox": [x, y, w, h]
                })
            
            clusters.append(cluster)
            
    return {"clusters": clusters}

@router.get("/clusters/{cluster_id}/faces")
async def get_cluster_faces(cluster_id: int, limit: int = 100, offset: int = 0):
    """Get faces belonging to a specific cluster with full photo details"""
    # Get cluster info
    cluster_row = execute_query(
        """
        SELECT pc.id, pc.cluster_name, pc.event_id, pc.thumbnail_photo_id, e.name as event_name 
        FROM people_clusters pc
        LEFT JOIN events e ON pc.event_id = e.id
        WHERE pc.id = %s
        """,
        (cluster_id,)
    )
    if not cluster_row:
        raise HTTPException(status_code=404, detail="Cluster not found")
    
    # Get total face count
    count_result = execute_query(
        "SELECT COUNT(*) as total FROM faces WHERE person_cluster_id = %s",
        (cluster_id,)
    )
    total = count_result[0]['total'] if count_result else 0
    
    # Get faces with photo info
    query = """
    SELECT f.id, f.photo_id, f.x, f.y, f.width, f.height, f.confidence, f.quality_score,
           p.file_path
    FROM faces f 
    JOIN photos p ON f.photo_id = p.id 
    WHERE f.person_cluster_id = %s 
    ORDER BY f.confidence DESC
    LIMIT %s OFFSET %s
    """
    rows = execute_query(query, (cluster_id, limit, offset))
    
    faces = []
    for row in rows:
        faces.append({
            "id": row['id'],
            "photo_id": row['photo_id'],
            "photo_url": row['file_path'],
            "bbox": [row['x'] or 0, row['y'] or 0, row['width'] or 0, row['height'] or 0],
            "confidence": row['confidence'] or 0.0,
            "quality_score": row['quality_score'] or 0.0
        })
    
    return {
        "faces": faces,
        "cluster": {
            "id": cluster_row[0]['id'],
            "cluster_name": cluster_row[0]['cluster_name'],
            "event_id": cluster_row[0]['event_id'],
            "event_name": cluster_row[0]['event_name']
        },
        "total": total
    }

@router.post("/clusters/rename")
async def rename_cluster(cluster_id: int = Form(...), name: str = Form(...)):
    """Update cluster name"""
    execute_update("UPDATE people_clusters SET cluster_name = %s WHERE id = %s", (name, cluster_id))
    return {"status": "success", "message": "Cluster renamed"}
