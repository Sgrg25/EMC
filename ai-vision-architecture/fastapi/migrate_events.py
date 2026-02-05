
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

def migrate():
    try:
        conn = mysql.connector.connect(**DB_CONFIG)
        cursor = conn.cursor()
        
        columns_to_add = [
            ("event_time", "VARCHAR(50)"),
            ("photography_service", "BOOLEAN DEFAULT TRUE"),
            ("data_retention", "VARCHAR(50) DEFAULT '3'"),
            ("photographer_id", "INT UNSIGNED"),
            ("status", "VARCHAR(50) DEFAULT 'active'"),
        ]
        
        for col_name, col_type in columns_to_add:
            try:
                cursor.execute(f"ALTER TABLE events ADD COLUMN {col_name} {col_type}")
                print(f"Added column {col_name}")
            except Exception as e:
                print(f"Column {col_name} might already exist: {e}")
        
        # Add foreign key for photographer_id
        try:
            cursor.execute("ALTER TABLE events ADD FOREIGN KEY (photographer_id) REFERENCES users(id) ON DELETE SET NULL")
            print("Added foreign key for photographer_id")
        except Exception as e:
            print(f"Foreign key for photographer_id might already exist: {e}")
            
        cursor.close()
        conn.close()
        print("Migration completed successfully")
    except Exception as e:
        print(f"Migration failed: {e}")

if __name__ == "__main__":
    migrate()
