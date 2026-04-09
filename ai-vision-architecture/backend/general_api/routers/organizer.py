from fastapi import APIRouter, HTTPException, Form
from typing import List, Optional
from database import execute_query, execute_insert, execute_update
import os

router = APIRouter(prefix="/organizer", tags=["organizer"])

@router.get("/events/{user_id}")
async def get_organizer_events(user_id: int):
    """Get all events associated with an organizer. Superadmin (999) sees all events."""
    if user_id == 999:
        query = """
            SELECT e.*, 
            (SELECT COUNT(*) FROM photos p WHERE p.event_id = e.id) as photo_count,
            (SELECT COUNT(*) FROM faces f JOIN photos p ON f.photo_id = p.id WHERE p.event_id = e.id) as face_count,
            (SELECT COUNT(*) FROM attendees a WHERE a.event_id = e.id) as attendee_count
            FROM events e
            ORDER BY e.created_at DESC
        """
        events = execute_query(query)
    else:
        query = """
            SELECT e.*, 
            (SELECT COUNT(*) FROM photos p WHERE p.event_id = e.id) as photo_count,
            (SELECT COUNT(*) FROM faces f JOIN photos p ON f.photo_id = p.id WHERE p.event_id = e.id) as face_count,
            (SELECT COUNT(*) FROM attendees a WHERE a.event_id = e.id) as attendee_count
            FROM events e
            JOIN user_events ue ON e.id = ue.event_id
            WHERE ue.user_id = %s AND ue.role = 'organizer'
            ORDER BY e.created_at DESC
        """
        events = execute_query(query, (user_id,))
    return {"status": "success", "events": events}

@router.get("/all")
async def get_all_organizers():
    """Get list of all registered organizers"""
    query = """
        SELECT id, full_name, email, organization, username, created_at FROM users 
        WHERE username NOT LIKE '%%photographer%%' AND username NOT LIKE '%%staff%%' AND email NOT LIKE '%%photographer%%' AND id != 999
        AND is_active = TRUE
        ORDER BY created_at DESC
    """
    organizers = execute_query(query)
    return {"status": "success", "organizers": organizers}

@router.get("/photographers")
async def get_all_photographers():
    """Get list of all registered photographers"""
    # Increased flexibility in photographer identification
    query = """
        SELECT id, full_name, email, organization, username FROM users 
        WHERE (username LIKE '%%photographer%%' OR username LIKE '%%staff%%' OR email LIKE '%%photographer%%')
        AND is_active = TRUE
    """
    photographers = execute_query(query)
    return {"status": "success", "photographers": photographers}

@router.get("/photographers/{event_id}")
async def get_photographers_by_event(event_id: int):
    """Get photographers assigned and available for a specific event"""
    # 1. Get Assigned
    assigned_query = """
        SELECT u.id, u.full_name, u.email, u.organization 
        FROM users u
        JOIN event_photographers ep ON u.id = ep.photographer_id
        WHERE ep.event_id = %s
    """
    assigned = execute_query(assigned_query, (event_id,))
    
    # 2. Get Available (Photographers NOT yet assigned to this event)
    # We use the same loose match as get_all_photographers
    available_query = """
        SELECT id, full_name, email, organization FROM users 
        WHERE (username LIKE '%%photographer%%' OR username LIKE '%%staff%%' OR email LIKE '%%photographer%%')
        AND is_active = TRUE
        AND id NOT IN (SELECT photographer_id FROM event_photographers WHERE event_id = %s)
    """
    available = execute_query(available_query, (event_id,))
    
    return {
        "status": "success", 
        "assigned": assigned,
        "available": available
    }

@router.post("/photographers/{event_id}/assign")
async def assign_photographer(event_id: int, photographer_id: int = Form(...)):
    """Assign a photographer to an event"""
    execute_update("INSERT INTO event_photographers (event_id, photographer_id) VALUES (%s, %s) ON CONFLICT DO NOTHING", (event_id, photographer_id))
    execute_update("INSERT INTO user_events (user_id, event_id, role) VALUES (%s, %s, %s) ON CONFLICT DO NOTHING", (photographer_id, event_id, 'photographer'))
    
    # Fetch details for notification
    event_data = execute_query("SELECT name, photographer_ids FROM events WHERE id = %s", (event_id,))
    user_data = execute_query("SELECT email FROM users WHERE id = %s", (photographer_id,))
    
    if event_data and user_data:
        event_name = event_data[0]['name']
        email = user_data[0]['email']
        
        # Determine base URL for link
        frontend_url = os.getenv('FRONTEND_URL', 'https://dev.digitalnexusai.com')
        event_link = f"{frontend_url}/photographer/login"
        
        from services.notification_service import notification_service
        notification_service.send_photographer_invitation(email, event_name, event_link)
        
    return {"status": "success", "message": "Photographer assigned"}

@router.delete("/photographers/{event_id}/remove/{photographer_id}")
async def remove_photographer(event_id: int, photographer_id: int):
    """Remove a photographer from an event"""
    execute_update("DELETE FROM event_photographers WHERE event_id = %s AND photographer_id = %s", (event_id, photographer_id))
    execute_update("DELETE FROM user_events WHERE event_id = %s AND user_id = %s AND role = 'photographer'", (event_id, photographer_id))
    return {"status": "success", "message": "Photographer removed"}

@router.delete("/photographers/{photographer_id}")
async def delete_photographer_entirely(photographer_id: int):
    """Delete a photographer from the system entirely (Superadmin feature)"""
    execute_update("DELETE FROM users WHERE id = %s", (photographer_id,))
    return {"status": "success", "message": "Photographer deleted"}
