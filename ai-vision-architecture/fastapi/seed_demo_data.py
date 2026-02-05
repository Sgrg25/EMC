import mysql.connector
import os
import requests
import logging
from dotenv import load_dotenv
import random
import shutil

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Load environment variables
# Assuming we are in ai-vision-architecture/fastapi/
current_dir = os.path.dirname(os.path.abspath(__file__))
project_root = os.path.dirname(current_dir)
env_path = os.path.join(project_root, 'db', '.env')

# Try loading from db/.env, fallback to local .env
if os.path.exists(env_path):
    load_dotenv(env_path)
else:
    load_dotenv(os.path.join(current_dir, '.env'))

DB_CONFIG = {
    'host': os.getenv('DB_HOST', 'localhost'),
    'port': int(os.getenv('DB_PORT', 3306)),
    'user': os.getenv('DB_USER', 'root'),
    'password': os.getenv('DB_PASSWORD', ''),
    'database': os.getenv('DB_NAME', 'digitalnexusai_emc_db'),
    'autocommit': True
}

UPLOAD_DIR = os.path.join(project_root, 'uploads')
EVENT_ID = 1

SAMPLE_IMAGES = [
    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1542909168-82c3e7fdca5c?auto=format&fit=crop&w=400&q=80", 
    "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=400&q=80"
]

def ensure_event_exists(cursor):
    cursor.execute("SELECT id FROM events WHERE id = %s", (EVENT_ID,))
    if not cursor.fetchone():
        logger.info(f"Creating Demo Event {EVENT_ID}...")
        cursor.execute("""
            INSERT INTO events (id, name, date, location, description, status) 
            VALUES (%s, 'Demo Launch Party', CURDATE(), 'Tech Hub', 'A demo event for testing clusters.', 'active')
        """, (EVENT_ID,))
    else:
        logger.info(f"Event {EVENT_ID} already exists.")

def download_image(url, filename):
    event_upload_dir = os.path.join(UPLOAD_DIR, 'events', str(EVENT_ID))
    os.makedirs(event_upload_dir, exist_ok=True)
    
    file_path = os.path.join(event_upload_dir, filename)
    if os.path.exists(file_path):
        return file_path
        
    try:
        response = requests.get(url, stream=True)
        if response.status_code == 200:
            with open(file_path, 'wb') as f:
                response.raw.decode_content = True
                shutil.copyfileobj(response.raw, f)
            logger.info(f"Downloaded {filename}")
            return file_path
    except Exception as e:
        logger.error(f"Failed to download {url}: {e}")
    return None

def ensure_user_exists(cursor):
    cursor.execute("SELECT id FROM users WHERE id = 1")
    if not cursor.fetchone():
        logger.info("Creating Demo User 1...")
        cursor.execute("""
            INSERT INTO users (id, username, email, password_hash, full_name, is_active)
            VALUES (1, 'demo_admin', 'demo@example.com', 'hash', 'Demo Admin', 1)
        """)
    else:
        logger.info("User 1 exists.")

def create_demo_data():
    conn = None
    try:
        conn = mysql.connector.connect(**DB_CONFIG)
        cursor = conn.cursor(dictionary=True)
        
        ensure_user_exists(cursor)
        ensure_event_exists(cursor)
        
        # Create Cluster 1 if needed
        logger.info("Checking/Creating Cluster 1...")
        # Check if ID 1 exists
        cursor.execute("SELECT id FROM people_clusters WHERE id = 1")
        if not cursor.fetchone():
            cursor.execute("""
                INSERT INTO people_clusters (id, event_id, cluster_name, created_at)
                VALUES (1, %s, 'demo_cluster_1', NOW())
            """, (EVENT_ID,))
        else:
            logger.info("Cluster 1 already exists. Adding more photos to it.")

        # Download and Insert Photos + Faces
        for i, url in enumerate(SAMPLE_IMAGES):
            filename = f"demo_face_{i+1}.jpg"
            file_path = download_image(url, filename)
            
            if file_path:
                # Relative path for DB
                rel_path = f"uploads/events/{EVENT_ID}/{filename}"
                
                # Insert Photo with all required fields
                logger.info(f"Inserting photo {filename} with user_id=1...")
                
                cursor.execute("""
                    INSERT INTO photos 
                    (event_id, user_id, file_path, original_filename, width, height, mime_type, file_size)
                    VALUES (%s, 1, %s, %s, 400, 400, 'image/jpeg', 102400)
                """, (EVENT_ID, rel_path, filename))
                    
                photo_id = cursor.lastrowid
                
                # Insert Face linked to Cluster 1
                cursor.execute("""
                    INSERT INTO faces (photo_id, person_cluster_id, x, y, width, height, confidence)
                    VALUES (%s, 1, 100, 100, 200, 200, 0.99)
                """, (photo_id,))
                
                # No thumbnail column in people_clusters, so skipping update.
                logger.info(f"Inserted Face for Photo {photo_id}")
                
        logger.info("Successfully seeded demo data for Cluster 1!")
        
    except mysql.connector.Error as err:
        logger.error(f"Database Error: {err}")
    finally:
        if conn:
            conn.close()

if __name__ == "__main__":
    create_demo_data()
