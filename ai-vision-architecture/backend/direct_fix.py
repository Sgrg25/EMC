import mysql.connector
import sys

def fix_it_hard():
    try:
        print("Connecting directly to MySQL...")
        conn = mysql.connector.connect(
            host='localhost',
            user='root',
            password='',
            database='digitalnexusai_emc_db',
            port=3306,
            autocommit=True
        )
        cursor = conn.cursor()
        
        print("Checking if column exists...")
        cursor.execute("DESCRIBE events")
        columns = [row[0] for row in cursor.fetchall()]
        print(f"Columns: {columns}")
        
        if 'event_size' not in columns:
            print("Adding event_size column...")
            cursor.execute("ALTER TABLE `events` ADD COLUMN `event_size` VARCHAR(50) DEFAULT '1-300' AFTER `data_retention` ")
            print("Success!")
        else:
            print("Already exists.")
            
        cursor.close()
        conn.close()
    except Exception as e:
        print(f"Hard fix failed: {e}")
        sys.exit(1)

if __name__ == "__main__":
    fix_it_hard()
