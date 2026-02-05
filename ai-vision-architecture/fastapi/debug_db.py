import mysql.connector
import os
from dotenv import load_dotenv

current_dir = os.path.dirname(os.path.abspath(__file__))
project_root = os.path.dirname(current_dir)
env_path = os.path.join(project_root, 'db', '.env')

if os.path.exists(env_path):
    load_dotenv(env_path)
else:
    load_dotenv(os.path.join(current_dir, '.env'))

DB_CONFIG = {
    'host': os.getenv('DB_HOST', 'localhost'),
    'port': int(os.getenv('DB_PORT', 3306)),
    'user': os.getenv('DB_USER', 'root'),
    'password': os.getenv('DB_PASSWORD', ''),
    'database': os.getenv('DB_NAME', 'digitalnexusai_emc_db')
}

def debug():
    try:
        conn = mysql.connector.connect(**DB_CONFIG)
        cursor = conn.cursor()
        
        print("\n--- Table: faces ---")
        try:
            cursor.execute("DESCRIBE faces")
            for row in cursor.fetchall():
                print(row)
        except Exception as e:
            print(e)
            
        conn.close()
    except Exception as e:
        print(f"Connection Error: {e}")

if __name__ == "__main__":
    debug()
