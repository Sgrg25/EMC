import mysql.connector
import os
from dotenv import load_dotenv

# Load environment variables
project_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
env_path = os.path.join(project_root, 'db', '.env')
load_dotenv(env_path)

DB_CONFIG = {
    'host': os.getenv('DB_HOST', 'localhost'),
    'port': int(os.getenv('DB_PORT', 3306)),
    'user': os.getenv('DB_USER', 'root'),
    'password': os.getenv('DB_PASSWORD', ''),
    'database': os.getenv('DB_NAME', 'digitalnexusai_emc_db'),
}

def check_photos():
    try:
        conn = mysql.connector.connect(**DB_CONFIG)
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("""
            SELECT e.id, e.name, COUNT(p.id) as photo_count
            FROM events e
            LEFT JOIN photos p ON e.id = p.event_id
            GROUP BY e.id, e.name
            ORDER BY e.id DESC
        """)
        
        events = cursor.fetchall()
        print(f"{'ID':<5} | {'Event Name':<30} | {'Photos':<10}")
        print("-" * 50)
        for event in events:
            print(f"{event['id']:<5} | {event['name']:<30} | {event['photo_count']:<10}")
            
        conn.close()
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    check_photos()
