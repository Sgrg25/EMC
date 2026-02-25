from database import execute_update, execute_query
import mysql.connector

def fix_schema():
    print("Checking schema...")
    try:
        results = execute_query("DESCRIBE events")
        columns = [row['Field'] for row in results]
        print(f"Current columns: {columns}")
        
        if 'event_size' not in columns:
            print("event_size column missing. Adding it...")
            execute_update("ALTER TABLE `events` ADD COLUMN `event_size` VARCHAR(50) DEFAULT '1-300' AFTER `data_retention` ")
            print("Successfully added event_size column.")
        else:
            print("event_size column already exists.")
            
    except Exception as e:
        print(f"Error during schema fix: {e}")

if __name__ == "__main__":
    fix_schema()
