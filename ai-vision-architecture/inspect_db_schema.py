import mysql.connector
import os
import json

# Database configuration (using default/assumed credentials or env vars if available)
DB_CONFIG = {
    'host': 'localhost',
    'user': 'root',
    'password': '', # Assuming empty password for local dev or standard default
    'database': 'digitalnexusai_emc_db'
}

def inspect_schema():
    try:
        conn = mysql.connector.connect(**DB_CONFIG)
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("DESCRIBE events")
        columns = cursor.fetchall()
        
        print(json.dumps(columns, default=str, indent=2))
        
        cursor.close()
        conn.close()
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    inspect_schema()
