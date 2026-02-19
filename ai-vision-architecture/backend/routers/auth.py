import hashlib
import logging
import random
from fastapi import APIRouter, HTTPException, Form, BackgroundTasks
from typing import Optional

from config import FRONTEND_URL

from database import execute_insert, execute_query, get_connection
from services.notification_service import notification_service
from schemas.auth import OrganizerRegister, OrganizerLogin, SendOTP, VerifyOTP

logger = logging.getLogger("auth_router")

router = APIRouter(prefix="/auth", tags=["auth"])

# Simple in-memory OTP store (Maintain consistency with original monolith)
otp_store = {}

def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

@router.post("/send-otp")
async def send_otp(email: str = Form(...), event_id: str = Form(...)):
    """Send OTP to email with robust error handling"""
    email = email.lower().strip()
    otp = str(random.randint(100000, 999999))
    otp_store[email] = otp
    
    logger.info(f"Generated OTP for {email}: {otp}")
    
    success = notification_service.send_otp_email(email, otp)
    if success:
        return {"status": "success", "message": f"OTP sent to {email}"}
    else:
        # Fallback for demo convenience (matches original logic)
        logger.warning(f"Failed to send email to {email}, but stored OTP {otp} for demo.")
        return {"status": "success", "message": "OTP generated (Demo Mode)", "otp_hint": otp}

@router.post("/verify-otp")
async def verify_otp(email: str = Form(...), otp: str = Form(...)):
    """Verify provided OTP"""
    email = email.lower().strip()
    otp = otp.strip()
    
    logger.info(f"Verifying OTP for {email}. Received: {otp}, Stored: {otp_store.get(email)}")
    
    if email in otp_store and otp_store[email] == otp:
        # Check if attendee already exists
        attendee = execute_query("SELECT id FROM attendees WHERE email = %s", (email,))
        attendee_id = attendee[0]['id'] if attendee else None
        
        return {
            "status": "success",
            "message": "OTP verified successfully",
            "attendee_id": attendee_id,
            "verified": True
        }
    else:
        raise HTTPException(status_code=401, detail="Invalid OTP")

@router.post("/register")
async def register_organizer(
    name: str = Form(...),
    organization: str = Form(...),
    email: str = Form(...),
    password: str = Form(...),
    role: str = Form("organizer")
):
    try:
        hashed_pw = hash_password(password)
        email_prefix = email.split('@')[0]
        hash_suffix = hashlib.md5(email.encode()).hexdigest()[:4]
        
        username = f"{email_prefix}_{'photographer_' if role == 'photographer' else ''}{hash_suffix}"
        
        query = """
        INSERT INTO users (username, email, password_hash, full_name, organization, is_active)
        VALUES (%s, %s, %s, %s, %s, 1)
        """
        user_id = execute_insert(query, (username, email, hashed_pw, name, organization))
        return {"status": "success", "user_id": user_id, "message": "Registration successful"}
    except Exception as e:
        if "Duplicate entry" in str(e):
            raise HTTPException(status_code=400, detail="Email already registered")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/login")
async def login_organizer(email: str = Form(...), password: str = Form(...)):
    hashed_pw = hash_password(password)
    user = execute_query(
        "SELECT id, full_name, email, organization, username FROM users WHERE (email = %s OR username = %s) AND password_hash = %s",
        (email, email, hashed_pw)
    )
    if user:
        return {"status": "success", "user": user[0], "message": "Login successful"}
    else:
        raise HTTPException(status_code=401, detail="Invalid credentials")

@router.post("/send-invitations")
async def send_invitations(
    background_tasks: BackgroundTasks,
    emails: str = Form(...), 
    event_id: int = Form(...)
):
    """
    Send invitations to a list of emails for a specific event.
    """
    # 1. Fetch event details to get name and QR code
    event = execute_query("SELECT name, qr_code_path FROM events WHERE id = %s", (event_id,))
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    event_data = event[0]
    event_name = event_data['name']
    qr_code_path = event_data.get('qr_code_path')
    
    # 2. Parse emails
    email_list = [e.strip() for e in emails.split(',') if e.strip()]
    
    # 3. Queue background tasks for sending emails
    # Note: registration_url_base is hardcoded here matching the frontend origin for now, 
    # or we could make it a config. Using localhost:5173 as verified in other files.
    frontend_origin = FRONTEND_URL 
    
    count = 0
    for email in email_list:
        background_tasks.add_task(
            notification_service.send_guest_invitation,
            email,
            event_name,
            event_id,
            frontend_origin,
            qr_code_path
        )
        count += 1

    logger.info(f"Queued {count} invitations for event {event_id}")
    return {"status": "success", "message": f"{count} invitations queued for sending"}
