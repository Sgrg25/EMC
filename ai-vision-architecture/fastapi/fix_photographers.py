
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
    'autocommit': True
}

def fix_photographers():
    print("Connecting to DB...")
    conn = mysql.connector.connect(**DB_CONFIG)
    cursor = conn.cursor(dictionary=True)
    
    # 1. Inspect existing users
    cursor.execute("SELECT id, username, full_name, email FROM users")
    users = cursor.fetchall()
    print(f"Found {len(users)} users.")
    
    # 2. Update Satya Paul and Nikkei Jay or anyone resembling a photographer who isn't marked
    # We'll just update everyone who isn't 'admin' or 'organizer' to be safe? No, that's risky.
    # Let's update by specific names mentioned in the prompt + anyone added recently via the form if we can identify.
    
    target_names = ['Satya', 'Nikkei', 'Lens', 'Photo']
    
    count = 0
    for u in users:
        is_target = any(t.lower() in u['full_name'].lower() for t in target_names)
        if is_target and 'photographer' not in u['username']:
            new_username = f"{u['username']}_photographer"
            print(f"Updating {u['full_name']} ({u['username']}) -> {new_username}")
            cursor.execute("UPDATE users SET username = %s WHERE id = %s", (new_username, u['id']))
            count += 1
            
    print(f"Updated {count} users.")
    conn.close()

if __name__ == "__main__":
    fix_photographers()
