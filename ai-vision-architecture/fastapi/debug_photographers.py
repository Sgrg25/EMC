
import mysql.connector
import os
from dotenv import load_dotenv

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

def check_photographers():
    conn = mysql.connector.connect(**DB_CONFIG)
    cursor = conn.cursor(dictionary=True)
    
    print("--- Users Table ---")
    cursor.execute("SELECT id, username, email, full_name, organization FROM users")
    users = cursor.fetchall()
    for u in users:
        print(u)
        
    print("\n--- User Events Table ---")
    cursor.execute("SELECT * FROM user_events")
    ue = cursor.fetchall()
    for e in ue:
        print(e)
        
    print("\n--- Photographers Query Result ---")
    query = """
    SELECT DISTINCT u.id, u.full_name, u.username, u.email 
    FROM users u
    LEFT JOIN user_events ue ON u.id = ue.user_id
    WHERE ue.role = 'photographer' OR u.username LIKE '%photographer%'
    """
    cursor.execute(query)
    photographers = cursor.fetchall()
    for p in photographers:
        print(p)

    conn.close()

if __name__ == "__main__":
    check_photographers()
