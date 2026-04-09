import os
import random
import string
import json
import logging
import qrcode
from PIL import Image, ImageDraw, ImageFont
from fastapi import APIRouter, HTTPException, Form, BackgroundTasks, UploadFile, File
from typing import Optional, List
import io

from config import BASE_DIR, FRONTEND_URL, BANNERS_DIR
from database import execute_query, execute_insert, execute_update, execute_update_safely, get_connection
from services.notification_service import notification_service
from fastapi.responses import FileResponse
import zipfile
import uuid

logger = logging.getLogger("events_router")

router = APIRouter(prefix="/events", tags=["events"])

@router.get("/")
async def get_events():
    """Get list of all events with photo counts"""
    query = """
    SELECT e.*, 
    (SELECT COUNT(*) FROM photos p WHERE p.event_id = e.id) as photo_count,
    (SELECT COUNT(*) FROM faces f JOIN photos p ON f.photo_id = p.id WHERE p.event_id = e.id) as face_count
    FROM events e
    ORDER BY e.created_at DESC
    """
    events = execute_query(query)
    # Map status to photos_upload_complete for frontend compatibility
    for e in events:
        e['photos_upload_complete'] = 1 if e.get('status') == 'completed' else 0
    return events

@router.post("/create")
async def create_event(
    background_tasks: BackgroundTasks,
    name: str = Form(...),
    date: str = Form(...),
    location: str = Form(...),
    description: Optional[str] = Form(None),
    admin_id: str = Form(...),
    time: Optional[str] = Form(None),
    photography_service: bool = Form(True),
    data_retention: str = Form('3'),
    photographer_ids: Optional[str] = Form(None),
    registration_url_base: Optional[str] = Form(None),
    event_type: str = Form('corporate'),
    owner_email: Optional[str] = Form(None),
    event_size: Optional[str] = Form('1-300'),
    billing_email: Optional[str] = Form(None),
    billing_name: Optional[str] = Form(None),
    street_address: Optional[str] = Form(None),
    city: Optional[str] = Form(None),
    state: Optional[str] = Form(None),
    pincode: Optional[str] = Form(None),
    amount: Optional[str] = Form(None),
    owner_name: Optional[str] = Form(None),
    owner_phone: Optional[str] = Form(None)
):
    logger.info(f"Creating event: {name} by admin {admin_id}")
    try:
        admin_id_int = int(admin_id)
        p_ids_int = []
        if photographer_ids and photographer_ids.strip():
            try:
                p_ids_raw = json.loads(photographer_ids)
                p_ids_int = [int(pid) for pid in p_ids_raw] if isinstance(p_ids_raw, list) else [int(p_ids_raw)]
            except:
                p_ids_int = [int(pid.strip()) for pid in photographer_ids.split(',') if pid.strip()]
        # Fetch organizer name
        organizer_name = "Unknown Organizer"
        admin_data = execute_query("SELECT full_name FROM users WHERE id = %s", (admin_id_int,))
        if admin_data:
            organizer_name = admin_data[0]['full_name']

        # Banner Selection
        banner_path = None
        try:
            folder_name = 'corporate'
            for key in ['wedding', 'birthday', 'corporate']:
                if key in event_type.lower():
                    folder_name = key
                    break
            banners_dir = os.path.join(BANNERS_DIR, folder_name)
            if os.path.exists(banners_dir):
                files = [f for f in os.listdir(banners_dir) if f.lower().endswith(('.png', '.jpg', '.jpeg'))]
                if files:
                    banner_path = f"/banners/{folder_name}/{random.choice(files)}"
        except Exception as e:
            logger.error(f"Banner error: {e}")

        # ID Generation
        prefix = 'oth'
        for k, p in {'birthday': 'brd', 'corporate': 'crp', 'wedding': 'wdg'}.items():
            if k in event_type.lower():
                prefix = p
                break
        event_uuid = f"{prefix} - {''.join(random.choices(string.digits, k=4))}"

        # Insert Event
        primary_p_id = p_ids_int[0] if p_ids_int else None
        query = """
            INSERT INTO events 
            (name, date, location, description, event_time, photography_service, data_retention, event_size, owner_email, photographer_id, created_by, status, banner_path, event_uuid, owner_phone)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'active', %s, %s, %s)
        """
        params = (name, date, location, description, time, photography_service, data_retention, event_size, owner_email, primary_p_id, admin_id_int, banner_path, event_uuid, owner_phone)
        event_id = execute_insert(query, params)

        # Insert Transaction
        if amount and billing_email:
            txn_query = """
                INSERT INTO transactions 
                (event_id, amount, event_name, event_owner, organizer_name, billing_email, billing_name, street_address, city, state, pincode, owner_phone)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            """
            txn_params = (event_id, amount, name, owner_name or owner_email, organizer_name, billing_email, billing_name, street_address, city, state, pincode, owner_phone)
            execute_insert(txn_query, txn_params)

        # Link Users
        execute_update("INSERT INTO user_events (user_id, event_id, role) VALUES (%s, %s, %s) ON CONFLICT DO NOTHING", (admin_id_int, event_id, 'organizer'))
        for pid in p_ids_int:
            execute_update("INSERT INTO event_photographers (event_id, photographer_id) VALUES (%s, %s) ON CONFLICT DO NOTHING", (event_id, pid))
            execute_update("INSERT INTO user_events (user_id, event_id, role) VALUES (%s, %s, %s) ON CONFLICT DO NOTHING", (pid, event_id, 'photographer'))

        # QR Code
        qr_dir = os.path.join(BASE_DIR, "uploads", "qrcodes")
        os.makedirs(qr_dir, exist_ok=True)
        img = qrcode.make(f"{FRONTEND_URL}/attendee-registration?eventId={event_id}").convert('RGB')
        qr_path = f"/uploads/qrcodes/event_{event_id}_qr.png"
        img.save(os.path.join(BASE_DIR, qr_path.lstrip('/')))
        execute_update_safely("UPDATE events SET qr_code_path = %s WHERE id = %s", (qr_path, event_id))

        # Notify Photographers
        for pid in p_ids_int:
            p_data = execute_query("SELECT email FROM users WHERE id = %s", (pid,))
            if p_data:
                background_tasks.add_task(notification_service.send_photographer_invitation, p_data[0]['email'], name, f"{FRONTEND_URL}/photographer/login")

        # Send Event Creation Confirmation exactly here
        if owner_email:
            background_tasks.add_task(
                notification_service.send_event_creation_confirmation, 
                owner_email, 
                name,
                date,
                time,
                location,
                f"{FRONTEND_URL}/organizer/dashboard"
            )

        return {"status": "success", "id": event_id, "event_uuid": event_uuid, "qr_code_path": qr_path, "banner_path": banner_path}

    except Exception as e:
        logger.error(f"Event creation failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/transactions/all")
async def get_all_transactions():
    """Get all transactions with event names (even if deleted)"""
    query = """
        SELECT 
            t.*, 
            COALESCE(e.name, t.event_name) as event_display_name,
            COALESCE(t.event_owner, e.owner_email) as owner_display
        FROM transactions t
        LEFT JOIN events e ON t.event_id = e.id
        ORDER BY t.created_at DESC
    """
    results = execute_query(query)
    return {"status": "success", "transactions": results}

@router.get("/{event_id}")
async def get_event_by_id(event_id: int):
    event = execute_query("SELECT * FROM events WHERE id = %s", (event_id,))
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    event_data = event[0]
    # Map status to photos_upload_complete for frontend compatibility
    event_data['photos_upload_complete'] = 1 if event_data.get('status') == 'completed' else 0

    # Add stats
    stats = execute_query("""
        SELECT 
            (SELECT COUNT(*) FROM photos WHERE event_id = %s) as photo_count,
            (SELECT COUNT(*) FROM attendees WHERE event_id = %s) as attendee_count
    """, (event_id, event_id))
    
    event_payload = {**event_data, **stats[0]}
    return {"status": "success", "event": event_payload}

@router.put("/{event_id}/banner")
async def update_event_banner(event_id: int, banner: UploadFile = File(...)):
    """
    Upload a new banner image for an existing event.
    Stored on S3 so it persists across Docker rebuilds.
    """
    event = execute_query("SELECT id FROM events WHERE id = %s", (event_id,))
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    ext = os.path.splitext(banner.filename)[1].lower() or ".jpg"
    if ext not in [".jpg", ".jpeg", ".png", ".webp"]:
        raise HTTPException(status_code=400, detail="Only jpg, jpeg, png, webp are allowed")

    s3_key = f"banners/events/{event_id}/banner{ext}"
    bucket_name = os.environ.get("AWS_S3_BUCKET_NAME", "photo-cluster-frontend")
    cloudfront_base = os.environ.get("CLOUDFRONT_URL", "https://dn1aj8426jdep.cloudfront.net")

    content = await banner.read()
    file_obj = io.BytesIO(content)

    from services.s3_service import upload_file_to_s3
    success = upload_file_to_s3(file_obj, bucket_name, s3_key, banner.content_type)
    if not success:
        raise HTTPException(status_code=500, detail="Failed to upload banner to S3")

    # Store as full CloudFront URL — survives any Docker rebuild
    banner_url = f"{cloudfront_base}/{s3_key}"
    execute_update("UPDATE events SET banner_path = %s WHERE id = %s", (banner_url, event_id))
    logger.info(f"Event {event_id} banner updated: {banner_url}")

    return {"status": "success", "banner_path": banner_url}

@router.delete("/{event_id}")

async def delete_event(event_id: int):
    logger.info(f"Deleting event {event_id}")

    # Step 1: Detach transactions (preserve billing history, just sever the FK link)
    # Use execute_update (not _safely) so failures are surfaced
    try:
        execute_update("UPDATE transactions SET event_id = NULL WHERE event_id = %s", (event_id,))
        logger.info(f"Detached transactions for event {event_id}")
    except Exception as e:
        logger.error(f"Could not detach transactions for event {event_id}: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to detach transactions: {str(e)}")

    # Step 2: Delete related data in dependency order to avoid other FK violations
    try:
        # Faces reference photos, so delete faces first
        execute_update_safely("DELETE FROM faces WHERE photo_id IN (SELECT id FROM photos WHERE event_id = %s)", (event_id,))
        execute_update_safely("DELETE FROM upload_jobs WHERE event_id = %s", (event_id,))
        execute_update_safely("DELETE FROM photos WHERE event_id = %s", (event_id,))
        execute_update_safely("DELETE FROM attendees WHERE event_id = %s", (event_id,))
        execute_update_safely("DELETE FROM event_photographers WHERE event_id = %s", (event_id,))
        execute_update_safely("DELETE FROM user_events WHERE event_id = %s", (event_id,))
    except Exception as e:
        logger.error(f"Error cleaning up related data for event {event_id}: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to clean up event data: {str(e)}")

    # Step 3: Delete folder from S3
    bucket_name = os.environ.get('AWS_S3_BUCKET_NAME', 'photo-cluster-frontend')
    prefix = f"uploads/{event_id}/"
    try:
        from services.s3_service import delete_folder_from_s3
        delete_folder_from_s3(bucket_name, prefix)
        logger.info(f"Deleted S3 folder {prefix} for event {event_id}")
    except Exception as e:
        logger.error(f"Error deleting S3 folder for event {event_id}: {e}")

    # Step 4: Finally delete the event itself
    execute_update("DELETE FROM events WHERE id = %s", (event_id,))
    logger.info(f"Event {event_id} deleted successfully")
    return {"status": "success", "message": f"Event {event_id} deleted"}

@router.put("/{event_id}/status")
async def update_event_status(event_id: int, status: str = Form(...)):
    """Update event status (active, completed, archived)"""
    execute_update("UPDATE events SET status = %s WHERE id = %s", (status, event_id))
    return {"status": "success", "message": f"Event {event_id} status updated to {status}"}

@router.get("/{event_id}/uploads")
async def get_upload_history(event_id: int):
    """Get upload history for an event from upload_jobs"""
    query = """
        SELECT 
            uj.*,
            a.name AS attendee_name,
            a.email AS attendee_email
        FROM upload_jobs uj
        LEFT JOIN attendees a ON uj.attendee_id = a.id
        WHERE uj.event_id = %s 
        ORDER BY uj.started_at DESC
    """
    results = execute_query(query, (event_id,))
    return {"status": "success", "uploads": results}

@router.get("/{event_id}/download-zip")
async def download_event_zip(event_id: int):
    """Download all photos for an event as ZIP"""
    zip_path = os.path.join(BASE_DIR, "downloads", f"event_{event_id}_{uuid.uuid4()}.zip")
    os.makedirs(os.path.dirname(zip_path), exist_ok=True)
    
    photos = execute_query("SELECT file_path FROM photos WHERE event_id = %s", (event_id,))
    
    with zipfile.ZipFile(zip_path, 'w') as zipf:
        for photo in photos:
            full_path = os.path.join(BASE_DIR, photo['file_path'])
            if os.path.exists(full_path):
                zipf.write(full_path, os.path.basename(full_path))
                
    return FileResponse(zip_path, filename=f"event_{event_id}.zip")
