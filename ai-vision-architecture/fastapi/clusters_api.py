"""
Face Clusters API endpoints for the Photo Clustering system
These endpoints handle retrieving and managing face clusters
"""

from fastapi import APIRouter, HTTPException, Form, Query
from pydantic import BaseModel
from typing import List, Dict, Optional, Any
import logging
import os

# Import database utilities
try:
    from database import execute_query, execute_insert, execute_update, test_connection
    from db_connection_checker import execute_query_safely, execute_update_safely
    has_database = True
except ImportError:
    logging.warning("Database module not available - using in-memory state")
    execute_query = None
    execute_insert = None
    execute_update = None
    test_connection = None
    execute_query_safely = None
    execute_update_safely = None
    has_database = False

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger("clusters_api")

# Create router with /clusters prefix
router = APIRouter(prefix="/face/clusters", tags=["clusters"])

# ==================== Data Models ====================

class FaceInfo(BaseModel):
    """Information about a detected face"""
    id: int
    bbox: List[int]  # [x, y, width, height]
    confidence: float
    photo_id: int
    photo_url: str

class ClusterInfo(BaseModel):
    """Information about a face cluster"""
    id: int
    name: str
    sample_faces: List[FaceInfo]
    total_faces: int

class ClusterList(BaseModel):
    """List of face clusters"""
    clusters: List[ClusterInfo]
    count: int
    event_id: int

class FaceList(BaseModel):
    """List of faces in a cluster"""
    faces: List[FaceInfo]
    count: int
    total: int
    cluster: Dict[str, Any]

class ClusterUpdateResponse(BaseModel):
    """Response for cluster update operations"""
    success: bool
    cluster_id: int
    message: str
    new_name: Optional[str] = None

# ==================== API Endpoints ====================

@router.get("/{event_id}", response_model=ClusterList)
async def get_face_clusters(event_id: int):
    """
    Get all face clusters for an event with ONE representative face per cluster
    
    Args:
        event_id: Event ID to get clusters for
        
    Returns:
        List of clusters with one representative face each (highest confidence)
    """
    logger.info(f"Face clusters requested for event: {event_id}")
    
    if not execute_query:
        return {"clusters": [], "count": 0, "event_id": event_id}
    
    try:
        # Get all clusters for this event
        clusters = None
        if execute_query_safely:
            clusters = execute_query_safely(
                "SELECT id, cluster_name FROM people_clusters WHERE event_id = %s",
                (event_id,)
            )
        elif execute_query:
            clusters = execute_query(
                "SELECT id, cluster_name FROM people_clusters WHERE event_id = %s",
                (event_id,)
            )
        
        if not clusters:
            return {"clusters": [], "count": 0, "event_id": event_id}
        
        result_clusters = []
        for cluster in clusters:
            cluster_id = cluster['id']
            
            # Get ONLY ONE representative face for this cluster (highest confidence)
            faces = None
            if execute_query_safely:
                faces = execute_query_safely(
                    """
                    SELECT f.id, f.x, f.y, f.width, f.height, f.confidence, 
                           p.id as photo_id, p.file_path
                    FROM faces f
                    JOIN photos p ON f.photo_id = p.id
                    WHERE f.person_cluster_id = %s
                    ORDER BY f.confidence DESC
                    LIMIT 1
                    """,
                    (cluster_id,)
                )
            elif execute_query:
                faces = execute_query(
                    """
                    SELECT f.id, f.x, f.y, f.width, f.height, f.confidence, 
                           p.id as photo_id, p.file_path
                    FROM faces f
                    JOIN photos p ON f.photo_id = p.id
                    WHERE f.person_cluster_id = %s
                    ORDER BY f.confidence DESC
                    LIMIT 1
                    """,
                    (cluster_id,)
                )
            
            if not faces:
                continue
            
            # Format single representative face
            face = faces[0]
            face_data = [{
                "id": face['id'],
                "bbox": [face['x'], face['y'], face['width'], face['height']],
                "confidence": face['confidence'],
                "photo_id": face['photo_id'],
                "photo_url": face['file_path'].replace('\\', '/')
            }]
            
            # Get total face count
            count_result = execute_query(
                "SELECT COUNT(*) as count FROM faces WHERE person_cluster_id = %s",
                (cluster_id,)
            )
            face_count = count_result[0]['count'] if count_result else 0
            
            result_clusters.append({
                "id": cluster_id,
                "name": cluster['cluster_name'],
                "sample_faces": face_data,  # Now contains only ONE face
                "total_faces": face_count
            })
        
        return {
            "clusters": result_clusters,
            "count": len(result_clusters),
            "event_id": event_id
        }
    
    except Exception as e:
        logger.error(f"Error fetching clusters: {e}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Failed to retrieve clusters: {str(e)}"
        )

@router.get("/{cluster_id}/faces", response_model=FaceList)
async def get_cluster_faces(
    cluster_id: int, 
    limit: int = Query(100, ge=1, le=1000), 
    offset: int = Query(0, ge=0)
):
    """
    Get all faces for a specific cluster
    
    Args:
        cluster_id: Cluster ID to get faces for
        limit: Maximum number of faces to return
        offset: Offset for pagination
        
    Returns:
        List of faces in the cluster
    """
    logger.info(f"Cluster faces requested for cluster: {cluster_id}")
    
    if not execute_query:
        return {"faces": [], "count": 0, "total": 0, "cluster": {}}
    
    try:
        # Get cluster info
        cluster = None
        if execute_query_safely:
            cluster = execute_query_safely(
                "SELECT id, cluster_name, event_id FROM people_clusters WHERE id = %s",
                (cluster_id,)
            )
        elif execute_query:
            cluster = execute_query(
                "SELECT id, cluster_name, event_id FROM people_clusters WHERE id = %s",
                (cluster_id,)
            )
        
        if not cluster:
            raise HTTPException(
                status_code=404,
                detail=f"Cluster not found: {cluster_id}"
            )
        
        # Get faces for this cluster
        faces = None
        if execute_query_safely:
            faces = execute_query_safely(
                """
                SELECT f.id, f.x, f.y, f.width, f.height, f.confidence, 
                       p.id as photo_id, p.file_path, p.original_filename,
                       p.width as photo_width, p.height as photo_height
                FROM faces f
                JOIN photos p ON f.photo_id = p.id
                WHERE f.person_cluster_id = %s
                ORDER BY f.confidence DESC
                LIMIT %s OFFSET %s
                """,
                (cluster_id, limit, offset)
            )
        elif execute_query:
            faces = execute_query(
                """
                SELECT f.id, f.x, f.y, f.width, f.height, f.confidence, 
                       p.id as photo_id, p.file_path, p.original_filename,
                       p.width as photo_width, p.height as photo_height
                FROM faces f
                JOIN photos p ON f.photo_id = p.id
                WHERE f.person_cluster_id = %s
                ORDER BY f.confidence DESC
                LIMIT %s OFFSET %s
                """,
                (cluster_id, limit, offset)
            )
        
        if not faces:
            return {"faces": [], "count": 0, "total": 0, "cluster": cluster[0]}
        
        # Format face data
        face_data = []
        for face in faces:
            face_data.append({
                "id": face['id'],
                "bbox": [face['x'], face['y'], face['width'], face['height']],
                "confidence": face['confidence'],
                "photo_id": face['photo_id'],
                "photo_url": face['file_path'].replace('\\', '/'),
                "filename": face['original_filename'],
                "photo_width": face['photo_width'],
                "photo_height": face['photo_height']
            })
        
        # Get total face count
        count_result = execute_query(
            "SELECT COUNT(*) as count FROM faces WHERE person_cluster_id = %s",
            (cluster_id,)
        )
        total_count = count_result[0]['count'] if count_result else 0
        
        return {
            "faces": face_data,
            "count": len(face_data),
            "total": total_count,
            "cluster": cluster[0]
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching cluster faces: {e}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Failed to retrieve cluster faces: {str(e)}"
        )

@router.post("/{cluster_id}/name", response_model=ClusterUpdateResponse)
async def update_cluster_name(cluster_id: int, name: str = Form(...)):
    """
    Update the name of a face cluster
    
    Args:
        cluster_id: ID of the cluster to update
        name: New name for the cluster
        
    Returns:
        Update result
    """
    logger.info(f"Updating name for cluster {cluster_id} to '{name}'")
    
    if not execute_update:
        raise HTTPException(
            status_code=503,
            detail="Database not available"
        )
    
    try:
        # Check if cluster exists
        cluster = None
        if execute_query_safely:
            cluster = execute_query_safely(
                "SELECT id FROM people_clusters WHERE id = %s",
                (cluster_id,)
            )
        elif execute_query:
            cluster = execute_query(
                "SELECT id FROM people_clusters WHERE id = %s",
                (cluster_id,)
            )
        
        if not cluster:
            raise HTTPException(
                status_code=404,
                detail=f"Cluster not found: {cluster_id}"
            )
        
        # Update cluster name
        affected = 0
        if execute_update_safely:
            affected = execute_update_safely(
                "UPDATE people_clusters SET cluster_name = %s WHERE id = %s",
                (name, cluster_id)
            ) or 0
        elif execute_update:
            affected = execute_update(
                "UPDATE people_clusters SET cluster_name = %s WHERE id = %s",
                (name, cluster_id)
            )
        
        if affected > 0:
            return {
                "success": True,
                "cluster_id": cluster_id,
                "message": f"Cluster name updated to '{name}'",
                "new_name": name
            }
        else:
            return {
                "success": False,
                "cluster_id": cluster_id,
                "message": "No changes made to cluster name",
                "new_name": name
            }
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating cluster name: {e}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Failed to update cluster name: {str(e)}"
        )

# ==================== Download Endpoint ====================

import io
import zipfile
from fastapi.responses import StreamingResponse

# Get base directory
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

@router.get("/{cluster_id}/download-zip")
async def download_cluster_photos_zip(cluster_id: int):
    """
    Generate and download a ZIP file containing all photos for a cluster.
    
    Args:
        cluster_id: Cluster ID to download photos for
        
    Returns:
        ZIP file as streaming response
    """
    logger.info(f"Cluster photo download requested for cluster: {cluster_id}")
    
    if not execute_query:
        raise HTTPException(status_code=503, detail="Database not available")
    
    try:
        # Get cluster info
        cluster = None
        if execute_query_safely:
            cluster = execute_query_safely(
                "SELECT id, cluster_name, event_id FROM people_clusters WHERE id = %s",
                (cluster_id,)
            )
        elif execute_query:
            cluster = execute_query(
                "SELECT id, cluster_name, event_id FROM people_clusters WHERE id = %s",
                (cluster_id,)
            )
        
        if not cluster:
            raise HTTPException(status_code=404, detail=f"Cluster not found: {cluster_id}")
        
        cluster_name = cluster[0]['cluster_name'] or f"cluster_{cluster_id}"
        
        # Get all photo paths for this cluster
        photos = None
        if execute_query_safely:
            photos = execute_query_safely(
                """
                SELECT DISTINCT p.file_path, p.original_filename
                FROM photos p
                JOIN faces f ON f.photo_id = p.id
                WHERE f.person_cluster_id = %s
                """,
                (cluster_id,)
            )
        elif execute_query:
            photos = execute_query(
                """
                SELECT DISTINCT p.file_path, p.original_filename
                FROM photos p
                JOIN faces f ON f.photo_id = p.id
                WHERE f.person_cluster_id = %s
                """,
                (cluster_id,)
            )
        
        if not photos:
            raise HTTPException(status_code=404, detail="No photos found for this cluster")
        
        # Create in-memory ZIP
        zip_buffer = io.BytesIO()
        
        with zipfile.ZipFile(zip_buffer, "a", zipfile.ZIP_DEFLATED, False) as zip_file:
            for idx, photo in enumerate(photos):
                file_path = photo['file_path']
                if not os.path.isabs(file_path):
                    full_path = os.path.join(BASE_DIR, file_path)
                else:
                    full_path = file_path
                
                if os.path.exists(full_path):
                    # Use original filename or generate one
                    arcname = photo['original_filename'] or f"photo_{idx+1}.jpg"
                    zip_file.write(full_path, arcname=arcname)
                else:
                    logger.warning(f"Photo file not found: {full_path}")
        
        # Seek to beginning
        zip_buffer.seek(0)
        
        # Generate safe filename
        safe_name = "".join([c for c in cluster_name if c.isalnum() or c in (' ', '-', '_')]).strip().replace(' ', '_')
        zip_filename = f"{safe_name}_photos.zip"
        
        return StreamingResponse(
            zip_buffer,
            media_type="application/zip",
            headers={"Content-Disposition": f"attachment; filename={zip_filename}"}
        )
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error generating cluster ZIP: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Failed to generate ZIP: {str(e)}")