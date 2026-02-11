import mysql.connector

DB_CONFIG = {
    'host': 'localhost',
    'user': 'root',
    'password': '',
    'database': 'digitalnexusai_emc_db'
}

def rename_column():
    try:
        conn = mysql.connector.connect(**DB_CONFIG)
        cursor = conn.cursor()
        
        # Check if column exists first
        cursor.execute("DESCRIBE events")
        columns = [col[0] for col in cursor.fetchall()]
        
        if 'event_id' in columns:
            print("Renaming 'event_id' to 'event_uuid'...")
            cursor.execute("ALTER TABLE events CHANGE event_id event_uuid VARCHAR(50) NOT NULL")
            conn.commit()
            print("Successfully renamed.")
        elif 'event_uuid' in columns:
            print("'event_uuid' already exists.")
        else:
            print("Column 'event_id' not found.")
            
        cursor.close()
        conn.close()
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    rename_column()
