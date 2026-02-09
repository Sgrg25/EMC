import mysql.connector
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

def add_photos_upload_complete_column():
    """
    Add photos_upload_complete column to events table if it doesn't exist
    """
    try:
        # Database connection
        connection = mysql.connector.connect(
            host=os.getenv('DB_HOST', 'localhost'),
            port=int(os.getenv('DB_PORT', 3306)),
            user=os.getenv('DB_USER', 'root'),
            password=os.getenv('DB_PASSWORD', ''),
            database=os.getenv('DB_NAME', 'event_management')
        )
        
        cursor = connection.cursor()
        
        # Check if column exists
        cursor.execute("""
            SELECT COUNT(*) 
            FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_SCHEMA = %s 
            AND TABLE_NAME = 'events' 
            AND COLUMN_NAME = 'photos_upload_complete'
        """, (os.getenv('DB_NAME', 'event_management'),))
        
        exists = cursor.fetchone()[0]
        
        if exists:
            print("✓ Column 'photos_upload_complete' already exists in events table")
        else:
            # Add the column
            cursor.execute("""
                ALTER TABLE events 
                ADD COLUMN photos_upload_complete TINYINT(1) DEFAULT 0
            """)
            connection.commit()
            print("✓ Successfully added 'photos_upload_complete' column to events table")
        
        cursor.close()
        connection.close()
        
    except mysql.connector.Error as err:
        print(f"✗ Database error: {err}")
        print(f"  Error Code: {err.errno}")
        print(f"  SQLSTATE: {err.sqlstate}")
        print(f"  Message: {err.msg}")
    except Exception as e:
        print(f"✗ Unexpected error: {e}")

if __name__ == "__main__":
    print("Adding photos_upload_complete column to events table...")
    add_photos_upload_complete_column()
