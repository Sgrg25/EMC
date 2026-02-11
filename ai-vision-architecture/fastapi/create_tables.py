
import mysql.connector
import os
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

def create_tables():
    conn = None
    try:
        conn = mysql.connector.connect(**DB_CONFIG)
        cursor = conn.cursor()
        
        # Users Table (Organizers)
        logger.info("Creating users table...")
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            username VARCHAR(255) UNIQUE,
            email VARCHAR(255) UNIQUE NOT NULL,
            password_hash VARCHAR(255) NOT NULL,
            full_name VARCHAR(255),
            organization VARCHAR(255),
            profile_photo_id INT UNSIGNED,
            is_active BOOLEAN DEFAULT TRUE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
        """)

        # Events Table
        logger.info("Creating events table...")
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS events (
            id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            date DATE,
            location VARCHAR(255),
            description TEXT,
            event_time VARCHAR(50),
            photography_service BOOLEAN DEFAULT TRUE,
            data_retention VARCHAR(50) DEFAULT '3',
            photographer_id INT UNSIGNED,
            status VARCHAR(50) DEFAULT 'active',
            event_uuid VARCHAR(50) UNIQUE NOT NULL,
            created_by INT UNSIGNED,
            qr_code_path VARCHAR(255),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
            FOREIGN KEY (photographer_id) REFERENCES users(id) ON DELETE SET NULL
        )
        """)
        
        # User Events (Permissions)
        logger.info("Creating user_events table...")
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS user_events (
            id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            user_id INT UNSIGNED NOT NULL,
            event_id INT UNSIGNED NOT NULL,
            role VARCHAR(50) DEFAULT 'organizer',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
            UNIQUE KEY unique_user_event (user_id, event_id)
        )
        """)

        # Attendees Table
        logger.info("Creating attendees table...")
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS attendees (
            id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            event_id INT UNSIGNED NOT NULL,
            name VARCHAR(255) NOT NULL,
            email VARCHAR(255) NOT NULL,
            phone VARCHAR(50),
            face_embedding_path VARCHAR(255),
            consent BOOLEAN DEFAULT FALSE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
        )
        """)
        
        # Photos Table
        logger.info("Creating photos table...")
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS photos (
            id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            event_id INT UNSIGNED NOT NULL,
            user_id INT UNSIGNED,
            file_path VARCHAR(255) NOT NULL,
            original_filename VARCHAR(255),
            mime_type VARCHAR(100),
            file_size BIGINT,
            width INT,
            height INT,
            upload_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
        )
        """)

        # Clusters Table (People)
        logger.info("Creating people_clusters table...")
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS people_clusters (
            id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            event_id INT UNSIGNED NOT NULL,
            cluster_name VARCHAR(255),
            thumbnail_photo_id INT UNSIGNED,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
        )
        """)
        
        # Faces Table
        logger.info("Creating faces table...")
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS faces (
            id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            photo_id INT UNSIGNED NOT NULL,
            person_cluster_id INT UNSIGNED,
            embedding_path VARCHAR(255),
            x INT,
            y INT,
            width INT,
            height INT,
            confidence FLOAT,
            quality_score FLOAT,
            detected_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (photo_id) REFERENCES photos(id) ON DELETE CASCADE,
            FOREIGN KEY (person_cluster_id) REFERENCES people_clusters(id) ON DELETE SET NULL
        )
        """)

        # Training Jobs Table
        logger.info("Creating training_jobs table...")
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS training_jobs (
            id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            event_id INT UNSIGNED NOT NULL,
            status VARCHAR(50) DEFAULT 'queued',
            progress INT DEFAULT 0,
            total_photos INT DEFAULT 0,
            photos_processed INT DEFAULT 0,
            faces_detected INT DEFAULT 0,
            unique_identities INT DEFAULT 0,
            error_message TEXT,
            started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            completed_at TIMESTAMP NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
        )
        """)

        # Upload Jobs Table
        logger.info("Creating upload_jobs table...")
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS upload_jobs (
            id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            event_id INT UNSIGNED NOT NULL,
            photographer_id INT UNSIGNED,
            folder_name VARCHAR(255),
            status VARCHAR(50) DEFAULT 'queued',
            progress INT DEFAULT 0,
            total_photos INT DEFAULT 0,
            photos_processed INT DEFAULT 0,
            photos_uploaded INT DEFAULT 0,
            photos_failed INT DEFAULT 0,
            error_message TEXT,
            started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            completed_at TIMESTAMP NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
            FOREIGN KEY (photographer_id) REFERENCES users(id) ON DELETE SET NULL
        )
        """)
        
        # Event Photographers (Many-to-Many)
        logger.info("Creating event_photographers table...")
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS event_photographers (
            id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            event_id INT UNSIGNED NOT NULL,
            photographer_id INT UNSIGNED NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
            FOREIGN KEY (photographer_id) REFERENCES users(id) ON DELETE CASCADE,
            UNIQUE KEY unique_event_photographer (event_id, photographer_id)
        )
        """)
        
        logger.info("All tables created successfully!")
        
    except mysql.connector.Error as err:
        logger.error(f"Error creating tables: {err}")
    finally:
        if conn:
            conn.close()

if __name__ == "__main__":
    create_tables()
