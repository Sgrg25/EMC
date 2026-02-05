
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
    'autocommit': True
}

def update_schema():
    conn = None
    try:
        conn = mysql.connector.connect(**DB_CONFIG)
        cursor = conn.cursor()
        
        # Check if column exists
        cursor.execute("SHOW COLUMNS FROM events LIKE 'qr_code_path'")
        result = cursor.fetchone()
        
        if not result:
            print("Adding qr_code_path column to events table...")
            cursor.execute("ALTER TABLE events ADD COLUMN qr_code_path VARCHAR(255)")
            print("Column added successfully.")
        else:
            print("Column qr_code_path already exists.")
            
    except mysql.connector.Error as err:
        print(f"Error: {err}")
    finally:
        if conn:
            conn.close()

if __name__ == "__main__":
    update_schema()
