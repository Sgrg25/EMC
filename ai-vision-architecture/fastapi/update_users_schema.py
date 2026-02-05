
import mysql.connector
import os
from dotenv import load_dotenv
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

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

def update_schema():
    conn = None
    try:
        conn = mysql.connector.connect(**DB_CONFIG)
        cursor = conn.cursor()
        
        # Check if column exists
        cursor.execute("SHOW COLUMNS FROM users LIKE 'organization'")
        result = cursor.fetchone()
        
        if not result:
            logger.info("Adding 'organization' column to 'users' table...")
            cursor.execute("ALTER TABLE users ADD COLUMN organization VARCHAR(255) AFTER email")
            logger.info("Column added successfully.")
        else:
            logger.info("'organization' column already exists.")
            
        # Check for password column (just to be sure what to call it)
        cursor.execute("SHOW COLUMNS FROM users LIKE '%password%'")
        pass_cols = cursor.fetchall()
        logger.info(f"Password columns found: {pass_cols}")
        
    except mysql.connector.Error as err:
        logger.error(f"Error: {err}")
    finally:
        if conn: conn.close()

if __name__ == "__main__":
    update_schema()
