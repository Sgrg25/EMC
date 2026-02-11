import mysql.connector

DB_CONFIG = {
    'host': 'localhost',
    'user': 'root',
    'password': '',
    'database': 'digitalnexusai_emc_db'
}

def check_photographers():
    try:
        conn = mysql.connector.connect(**DB_CONFIG)
        cursor = conn.cursor(dictionary=True)
        
        # Check event_photographers table
        cursor.execute("SELECT * FROM event_photographers")
        ep_data = cursor.fetchall()
        print("=== Event Photographers ===")
        for row in ep_data:
            print(row)
        print(f"Total: {len(ep_data)}")
        
        # Check user_events table
        cursor.execute("SELECT * FROM user_events WHERE role='photographer'")
        ue_data = cursor.fetchall()
        print("\n=== User Events (Photographers) ===")
        for row in ue_data:
            print(row)
        print(f"Total: {len(ue_data)}")
        
        cursor.close()
        conn.close()
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    check_photographers()
