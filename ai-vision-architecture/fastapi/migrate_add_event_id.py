import mysql.connector
import os
import random
import string
from dotenv import load_dotenv
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Load environment variables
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

def generate_event_id(event_type='other'):
    """Generate a unique event ID in format prefix - XXXX (numeric)"""
    type_prefix_map = {
        'birthday': 'brd',
        'corporate': 'crp',
        'wedding': 'wdg'
    }
    
    # Determine prefix based on event_type
    et_lower = str(event_type).lower()
    prefix = 'oth'
    for key, pfx in type_prefix_map.items():
        if key in et_lower:
            prefix = pfx
            break
            
    suffix = ''.join(random.choices(string.digits, k=4))
    return f"{prefix} - {suffix}"

def migrate_db():
    conn = None
    try:
        conn = mysql.connector.connect(**DB_CONFIG)
        cursor = conn.cursor(dictionary=True)
        
        # Check if column exists
        cursor.execute("DESCRIBE events")
        columns = [row['Field'] for row in cursor.fetchall()]
        
        if 'event_id' in columns:
            logger.info("Column 'event_id' already exists in 'events' table.")
        else:
            logger.info("Adding 'event_id' column to 'events' table...")
            # Add column as nullable first
            cursor.execute("ALTER TABLE events ADD COLUMN event_id VARCHAR(50) UNIQUE DEFAULT NULL")
            logger.info("Column added.")
            
        # Backfill existing events (including non-numeric ones)
        logger.info("Backfilling existing events with numeric event_id...")
        cursor.execute("SELECT id, event_id FROM events")
        events = cursor.fetchall()
        
        updated_count = 0
        for event in events:
            # Check if event_id is null or contains non-numeric characters in the suffix
            current_id = event['event_id']
            needs_update = False
            
            if not current_id:
                needs_update = True
            else:
                suffix = current_id.split('-')[-1]
                if not suffix.isdigit():
                    needs_update = True
            
            if needs_update:
                new_event_id = generate_event_id()
                # Ensure uniqueness (simple retry loop)
                while True:
                    try:
                        cursor.execute("UPDATE events SET event_id = %s WHERE id = %s", (new_event_id, event['id']))
                        conn.commit()
                        break
                    except mysql.connector.Error as err:
                        if err.errno == 1062: # Duplicate entry
                            new_event_id = generate_event_id()
                        else:
                            raise
                updated_count += 1
                logger.info(f"Updated event {event['id']} with numeric event_id: {new_event_id}")
        
        logger.info(f"Backfilled {updated_count} events.")
        
        # Make column NOT NULL (optional, but good practice if all rows are filled)
        # Note: If there were concurrent inserts without event_id, this might fail unless we handle them.
        # For now, let's keep it nullable or set it to NOT NULL if we are sure.
        # Given this is a migration script, maybe safer to leave it nullable for a moment or enforce it if we want strict schema.
        # User requested "store event id there", implies robust storage. Let's try to set NOT NULL if table is not empty.
        
        cursor.execute("ALTER TABLE events MODIFY COLUMN event_id VARCHAR(50) NOT NULL")
        logger.info("Column 'event_id' altered to NOT NULL.")
            
    except mysql.connector.Error as err:
        logger.error(f"Error migrating database: {err}")
    finally:
        if conn:
            conn.close()

if __name__ == "__main__":
    migrate_db()
