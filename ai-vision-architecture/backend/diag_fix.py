import mysql.connector
import sys

def diag_fix():
    print("Starting Diagnostic Fix...")
    db_params = {
        'host': 'localhost',
        'user': 'root',
        'password': '',
        'database': 'digitalnexusai_emc_db',
        'port': 3306,
        'connection_timeout': 5
    }
    
    try:
        print(f"Attempting connection to {db_params['host']} as {db_params['user']}...")
        conn = mysql.connector.connect(**db_params)
        print("Connected!")
        cursor = conn.cursor(dictionary=True)
        
        print("Checking tables...")
        cursor.execute("SHOW TABLES")
        tables = [list(row.values())[0] for row in cursor.fetchall()]
        print(f"Tables: {tables}")
        
        if 'events' not in tables:
            print("ERROR: 'events' table not found in this database!")
            return
            
        print("Checking 'events' structure...")
        cursor.execute("DESCRIBE events")
        columns = [row['Field'] for row in cursor.fetchall()]
        print(f"Current columns: {columns}")
        
        if 'event_size' not in columns:
            print("Adding event_size column...")
            cursor.execute("ALTER TABLE `events` ADD COLUMN `event_size` VARCHAR(50) DEFAULT '1-300' AFTER `data_retention` ")
            print("SUCCESS: event_size added.")
        else:
            print("event_size already exists.")
            
        conn.commit()
        cursor.close()
        conn.close()
        print("Done.")
        
    except mysql.connector.Error as err:
        print(f"MySQL Error: {err}")
    except Exception as e:
        print(f"General Error: {e}")

if __name__ == "__main__":
    diag_fix()
