"""
Quick diagnostic to check training job status
"""
import mysql.connector
import os
from dotenv import load_dotenv

# Load environment variables
project_root = os.path.dirname(os.path.abspath(__file__))
env_path = os.path.join(project_root, 'db', '.env')
load_dotenv(env_path)

# Database configuration
DB_CONFIG = {
    'host': os.getenv('DB_HOST', 'localhost'),
    'port': int(os.getenv('DB_PORT', 3306)),
    'user': os.getenv('DB_USER', 'root'),
    'password': os.getenv('DB_PASSWORD', ''),
    'database': os.getenv('DB_NAME', 'ai_vision_db'),
}

print("Connecting to database...")
conn = mysql.connector.connect(**DB_CONFIG)
cursor = conn.cursor(dictionary=True)

# Check latest training job
print("\n=== Latest Training Jobs ===")
cursor.execute("""
    SELECT id, event_id, status, progress, photos_processed, 
           faces_detected, unique_identities, error_message,
           started_at, completed_at
    FROM training_jobs 
    ORDER BY id DESC 
    LIMIT 5
""")
jobs = cursor.fetchall()

for job in jobs:
    print(f"\nJob ID: {job['id']}")
    print(f"  Event: {job['event_id']}")
    print(f"  Status: {job['status']}")
    print(f"  Progress: {job['progress']}%")
    print(f"  Photos: {job['photos_processed']}")
    print(f"  Faces: {job['faces_detected']}")
    print(f"  Unique: {job['unique_identities']}")
    if job['error_message']:
        print(f"  Error: {job['error_message']}")
    print(f"  Started: {job['started_at']}")
    print(f"  Completed: {job['completed_at']}")

# Check photos count
print("\n=== Photos Count ===")
cursor.execute("SELECT event_id, COUNT(*) as count FROM photos GROUP BY event_id")
photos = cursor.fetchall()
for p in photos:
    print(f"Event {p['event_id']}: {p['count']} photos")

# Check faces count
print("\n=== Faces Count ===")
cursor.execute("SELECT COUNT(*) as count FROM faces")
faces = cursor.fetchone()
print(f"Total faces: {faces['count']}")

# Check clusters count
print("\n=== Clusters Count ===")
cursor.execute("SELECT COUNT(*) as count FROM people_clusters")
clusters = cursor.fetchone()
print(f"Total clusters: {clusters['count']}")

cursor.close()
conn.close()
