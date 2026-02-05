import mysql.connector
import face_recognition
import numpy as np
import os
import cv2
from dotenv import load_dotenv

# Load environment variables
current_dir = os.path.dirname(os.path.abspath(__file__))
project_root = os.path.dirname(current_dir)
env_path = os.path.join(project_root, 'db', '.env')

if os.path.exists(env_path):
    load_dotenv(env_path)
else:
    load_dotenv(os.path.join(current_dir, '.env'))

DB_CONFIG = {
    'host': os.getenv('DB_HOST', 'localhost'),
    'port': int(os.getenv('DB_PORT', 3306)),
    'user': os.getenv('DB_USER', 'root'),
    'password': os.getenv('DB_PASSWORD', ''),
    'database': os.getenv('DB_NAME', 'digitalnexusai_emc_db'),
    'autocommit': True
}

def generate_embeddings():
    conn = None
    try:
        conn = mysql.connector.connect(**DB_CONFIG)
        cursor = conn.cursor(dictionary=True)
        
        # Ensure embeddings directory exists
        embeddings_dir = os.path.join(project_root, 'uploads', 'embeddings')
        os.makedirs(embeddings_dir, exist_ok=True)
        
        # Fetch faces without embeddings
        query = """
            SELECT f.id, f.photo_id, p.file_path 
            FROM faces f 
            JOIN photos p ON f.photo_id = p.id 
            WHERE f.embedding_path IS NULL
        """
        cursor.execute(query)
        faces_to_process = cursor.fetchall()
        
        print(f"Found {len(faces_to_process)} faces to process.")
        
        for face in faces_to_process:
            face_id = face['id']
            rel_file_path = face['file_path']
            abs_file_path = os.path.join(project_root, rel_file_path)
            
            print(f"Processing Face {face_id} from {rel_file_path}...")
            
            if not os.path.exists(abs_file_path):
                print(f" - Image not found: {abs_file_path}")
                continue
                
            try:
                # Load image
                image = face_recognition.load_image_file(abs_file_path)
                
                # Detect faces (Re-detect to ensure validity and getting correct encoding)
                # We use HOG model (faster)
                face_locations = face_recognition.face_locations(image)
                
                if not face_locations:
                    print(" - No faces detected in image.")
                    continue
                    
                # Pick the largest face if multiple
                # Location format: (top, right, bottom, left)
                # Area = (bottom - top) * (right - left)
                best_loc = max(face_locations, key=lambda loc: (loc[2] - loc[0]) * (loc[1] - loc[3]))
                
                top, right, bottom, left = best_loc
                
                # Compute encoding
                encodings = face_recognition.face_encodings(image, known_face_locations=[best_loc])
                
                if not encodings:
                    print(" - Could not compute encoding.")
                    continue
                    
                embedding = encodings[0]
                
                # Save embedding to disk
                embedding_filename = f"face_{face_id}.npy"
                rel_embedding_path = f"uploads/embeddings/{embedding_filename}"
                abs_embedding_path = os.path.join(project_root, rel_embedding_path)
                
                np.save(abs_embedding_path, embedding)
                
                # Update DB
                # DB schema: x, y, width, height, embedding_path
                # Our loc: top(y), right(x+w), bottom(y+h), left(x)
                x = left
                y = top
                width = right - left
                height = bottom - top
                
                update_query = """
                    UPDATE faces 
                    SET x = %s, y = %s, width = %s, height = %s, embedding_path = %s
                    WHERE id = %s
                """
                cursor.execute(update_query, (x, y, width, height, rel_embedding_path, face_id))
                print(f" - Updated DB: Loc ({x},{y},{width},{height}), Emb saved.")
                
            except Exception as e:
                print(f" - Error processing face {face_id}: {e}")
                
        print("Done.")
        
    except mysql.connector.Error as err:
        print(f"Database Error: {err}")
    finally:
        if conn:
            conn.close()

if __name__ == "__main__":
    generate_embeddings()
