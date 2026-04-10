import os
import logging
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from botocore.exceptions import ClientError

from services.s3_service import generate_presigned_url, get_s3_client

logger = logging.getLogger("cinematic_router")

router = APIRouter(prefix="/cinematic", tags=["cinematic"])

BUCKET = os.environ.get('AWS_S3_BUCKET_NAME', 'photo-cluster-frontend')


def _s3_key(event_id: str, user_id: str) -> str:
    """Build a safe S3 key for a compiled cinematic video."""
    safe_eid = str(event_id).replace('/', '-').replace('\\', '-').replace('..', '')
    safe_uid = str(user_id).replace('/', '-').replace('\\', '-').replace('..', '')
    return f"cinematic_videos/{safe_eid}/{safe_uid}/cinematic.mp4"


class PresignedUploadRequest(BaseModel):
    event_id: str
    user_id: str


@router.get("/status")
async def get_cinematic_status(event_id: str, user_id: str):
    """
    Check whether a compiled cinematic video already exists in S3.
    Returns a 1-hour presigned GET URL if it does.
    """
    key = _s3_key(event_id, user_id)
    client = get_s3_client()
    if not client:
        raise HTTPException(status_code=503, detail="S3 client unavailable")

    try:
        client.head_object(Bucket=BUCKET, Key=key)
        # File exists — return a presigned download URL (1-hour expiry)
        url = generate_presigned_url(BUCKET, key, operation='get_object', expiry=3600)
        return {"exists": True, "download_url": url, "s3_key": key}

    except ClientError as e:
        code = e.response.get('Error', {}).get('Code', '')
        if code in ('404', 'NoSuchKey'):
            return {"exists": False, "download_url": None}
        logger.error(f"S3 head_object failed for {key}: {e}")
        raise HTTPException(status_code=500, detail=str(e))

    except Exception as e:
        # Soft-fail — just report not found so compilation can proceed
        logger.warning(f"Cinematic status check error for {key}: {e}")
        return {"exists": False, "download_url": None}


@router.post("/presigned-upload")
async def get_presigned_upload_url(request: PresignedUploadRequest):
    """
    Generate a presigned S3 PUT URL so the browser can upload the compiled
    MP4 directly to S3 without routing video data through the backend server.
    Valid for 30 minutes — enough time for browser compilation + upload.
    """
    key = _s3_key(request.event_id, request.user_id)
    try:
        url = generate_presigned_url(
            BUCKET,
            key,
            operation='put_object',
            expiry=1800,
            extra_params={'ContentType': 'video/mp4'},
        )
        if not url:
            raise ValueError("generate_presigned_url returned None")
        return {"upload_url": url, "s3_key": key}

    except Exception as e:
        logger.error(f"Failed to generate presigned upload URL for {key}: {e}")
        raise HTTPException(status_code=500, detail="Could not generate upload URL")


@router.get("/presigned-download")
async def get_presigned_download_url(event_id: str, user_id: str):
    """
    Generate a presigned S3 GET URL for the compiled cinematic MP4.
    Valid for 1 hour.
    """
    key = _s3_key(event_id, user_id)
    try:
        url = generate_presigned_url(BUCKET, key, operation='get_object', expiry=3600)
        if not url:
            raise ValueError("generate_presigned_url returned None")
        return {"download_url": url}

    except Exception as e:
        logger.error(f"Failed to generate presigned download URL for {key}: {e}")
        raise HTTPException(status_code=500, detail="Could not generate download URL")
