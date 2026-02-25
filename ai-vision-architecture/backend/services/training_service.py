import os
import cv2
import logging
import uuid
import numpy as np
from datetime import datetime
from PIL import Image

# For absolute imports to work via sys.path set in main.py
try:
    from database import execute_query, execute_insert, execute_update
    from services.face_service import face_service
    from services.clustering_service import clustering_service
    from services.notification_service import notification_service
    from config import BASE_DIR
except ImportError:
    # Fallback for direct script execution or testing
    from .database import execute_query, execute_insert, execute_update
    from .services.face_service import face_service
    from .services.clustering_service import clustering_service
    from .services.notification_service import notification_service
    from .config import BASE_DIR

logger = logging.getLogger("training_service")

class TrainingService:
    def __init__(self):
        self.metrics = {
            "total_photos": 0,
            "total_faces": 0,
            "unique_identities": 0,
            "completion_status": "0%",
            "last_training_timestamp": None,
            "training_in_progress": False
        }

    def process_training_job(self, training_job_id: int, event_id: int):
        """Full training pipeline: Cleanup -> Detection -> Clustering -> Notification"""
        logger.info(f"Starting training job {training_job_id} for event {event_id}")
        self.metrics["training_in_progress"] = True
        
        try:
            # Update event status to processing
            execute_update("UPDATE events SET status = 'processing' WHERE id = %s", (event_id,))

            # 1. Cleanup old data
            execute_update("DELETE FROM people_clusters WHERE event_id = %s", (event_id,))
            
            # 2. Load models
            if not face_service.load_models():
                raise Exception("Failed to load face models")

            # 3. Get photos
            photos = execute_query("SELECT id, file_path FROM photos WHERE event_id = %s", (event_id,))
            if not photos:
                logger.info("No photos to process.")
                execute_update("UPDATE training_jobs SET status = 'completed', progress = 100 WHERE id = %s", (training_job_id,))
                return

            all_embeddings = []
            face_records = []
            
            for idx, photo in enumerate(photos):
                photo_path = os.path.join(BASE_DIR, photo['file_path'])
                if not os.path.exists(photo_path): continue
                
                img = cv2.imread(photo_path)
                if img is None: continue
                
                # Detect ALL faces in this photo
                detected_faces = face_service.get_all_faces(img)
                
                for face_data in detected_faces:
                    embedding = face_data['embedding']
                    all_embeddings.append(embedding)
                    face_records.append({
                        "photo_id": photo["id"],
                        "embedding": embedding,
                        "bbox": face_data['bbox'],
                        "confidence": face_data['confidence'],
                        "quality": face_data.get('quality', 0.0)
                    })
                
                # Update progress
                progress = int((idx + 1) / len(photos) * 70)  # Detection = 0-70%
                execute_update("UPDATE training_jobs SET progress = %s, photos_processed = %s, faces_detected = %s WHERE id = %s",
                    (progress, idx + 1, len(face_records), training_job_id))
            
            logger.info(f"Detection complete: {len(face_records)} faces from {len(photos)} photos")
            
            # 4. Clustering with Chinese Whispers + merge_oversplit
            unique_identities = 0
            if len(all_embeddings) >= 2:
                # Normalize embeddings for cosine similarity
                embeddings_array = np.array(all_embeddings)
                norm = np.linalg.norm(embeddings_array, axis=1, keepdims=True)
                embeddings_array = embeddings_array / (norm + 1e-10)

                # Compute Cosine Similarity Matrix
                similarity_matrix = np.dot(embeddings_array, embeddings_array.T)
                
                # Step 1: Chinese Whispers clustering
                labels = clustering_service.chinese_whispers(similarity_matrix, threshold=0.40, iterations=30)
                logger.info(f"Chinese Whispers produced {len(np.unique(labels))} clusters")
                
                # Step 2: Merge over-split clusters using centroid similarity
                labels = clustering_service.merge_oversplit(embeddings_array, labels, similarity_matrix, threshold=0.55)
                logger.info(f"After merge_oversplit: {len(np.unique(labels))} clusters")
                
                unique_identities = len(np.unique(labels))
                
                # Update progress
                execute_update("UPDATE training_jobs SET progress = 85 WHERE id = %s", (training_job_id,))
                
                # Calculate cluster centroids for signatures and matching
                centroids = {}
                for label in np.unique(labels):
                    mask = labels == label
                    c_vars = embeddings_array[mask]
                    centroid = np.mean(c_vars, axis=0)
                    centroids[label] = centroid / (np.linalg.norm(centroid) + 1e-10)

                # Save clusters and associate faces
                cluster_map = {}  # Map label -> DB ID
                cluster_thumbnails = {}  # Map label -> best quality face
                
                # First pass: find best quality face for each cluster (for thumbnail)
                for i, label in enumerate(labels):
                    fr = face_records[i]
                    if label not in cluster_thumbnails or fr['quality'] > cluster_thumbnails[label]['quality']:
                        cluster_thumbnails[label] = fr
                
                for label in np.unique(labels):
                    cluster_name = f"Person_{int(label) + 1}"
                    thumbnail_photo_id = cluster_thumbnails[label]['photo_id']
                    signature = centroids[label].astype(np.float32).tobytes() # Convert centroid to bytes
                    cluster_id = execute_insert(
                        "INSERT INTO people_clusters (event_id, cluster_name, thumbnail_photo_id, signature) VALUES (%s, %s, %s, %s)",
                        (event_id, cluster_name, thumbnail_photo_id, signature)
                    )
                    cluster_map[label] = cluster_id

                # Update faces with cluster IDs
                for i, label in enumerate(labels):
                    cluster_id = cluster_map[label]
                    face_record = face_records[i]
                    
                    x, y, w, h = face_record['bbox']
                    confidence = face_record['confidence']
                    quality = face_record['quality']

                    # Check if face exists for this photo (may have multiple faces per photo now)
                    existing = execute_query(
                        "SELECT id FROM faces WHERE photo_id = %s AND x = %s AND y = %s",
                        (face_record["photo_id"], x, y)
                    )
                    
                    if existing:
                        execute_update(
                            "UPDATE faces SET person_cluster_id = %s, embedding_path = 'blob', width=%s, height=%s, confidence=%s, quality_score=%s WHERE id = %s",
                            (cluster_id, w, h, confidence, quality, existing[0]['id'])
                        )
                    else:
                        execute_insert(
                            "INSERT INTO faces (photo_id, person_cluster_id, embedding_path, x, y, width, height, confidence, quality_score) VALUES (%s, %s, 'blob', %s, %s, %s, %s, %s, %s)",
                            (face_record["photo_id"], cluster_id, x, y, w, h, confidence, quality)
                        )

                # 4b. Match Clusters to Attendees
                self.match_attendees_to_clusters(event_id, labels, face_records, cluster_map)

            # 5. Success update
            execute_update(
                "UPDATE training_jobs SET status = 'completed', progress = 100, unique_identities = %s, completed_at = %s WHERE id = %s",
                (unique_identities, datetime.now(), training_job_id)
            )

            # Update event status to completed
            execute_update("UPDATE events SET status = 'completed' WHERE id = %s", (event_id,))
            
            # 6. Notify Organizer
            try:
                event_info = execute_query(
                    "SELECT e.name, u.email, e.owner_email FROM events e JOIN users u ON e.created_by = u.id WHERE e.id = %s",
                    (event_id,)
                )
                if event_info:
                    creator_email = event_info[0]['email']
                    owner_email = event_info[0]['owner_email']
                    event_name = event_info[0]['name']
                    
                    # Notify the original creator
                    notification_service.send_organizer_processing_complete(
                        creator_email,
                        event_name,
                        f"https://events.digitalnexusai.com/ZAF/organizer/dashboard"
                    )
                    
                    # Notify the specified owner if they are different from the creator
                    if owner_email and owner_email != creator_email:
                        notification_service.send_organizer_processing_complete(
                            owner_email,
                            event_name,
                            f"https://events.digitalnexusai.com/ZAF/organizer/dashboard"
                        )
            except Exception as e:
                logger.error(f"Failed to notify organizer: {e}")

            # 7. Notify Attendees
            try:
                # Re-fetch event name just in case Step 6 was skipped or failed
                event_name = "Your Event"
                event_res = execute_query("SELECT name FROM events WHERE id = %s", (event_id,))
                if event_res: event_name = event_res[0]['name']

                # Reuse pre-calculated centroids for attendee matching
                attendees = execute_query(
                    "SELECT id, name, email, face_embedding_path FROM attendees WHERE event_id = %s",
                    (event_id,)
                )
                
                if attendees:
                    logger.info(f"Checking matching for {len(attendees)} attendees and {len(centroids) if 'centroids' in locals() else 0} clusters")
                    for attendee in attendees:
                        has_matches = False
                        best_label = None
                        
                        # Only try matching if we actually found clusters
                        if 'centroids' in locals() and len(centroids) > 0 and attendee['face_embedding_path']:
                            emb_path = attendee['face_embedding_path']
                            full_emb_path = os.path.join(BASE_DIR, emb_path)
                            if os.path.exists(full_emb_path):
                                try:
                                    # allow_pickle=True handles legacy registrations that saved dicts
                                    attendee_data = np.load(full_emb_path, allow_pickle=True)
                                    
                                    # Safety: handle both 0-d object arrays (pickled dict) and raw arrays
                                    if attendee_data.ndim == 0:
                                        # If it's a 0-d array, it's likely the pickled face_record dict
                                        data_item = attendee_data.item()
                                        if isinstance(data_item, dict) and 'embedding' in data_item:
                                            attendee_emb = np.array(data_item['embedding'])
                                        else:
                                            attendee_emb = np.array(data_item)
                                    else:
                                        # Regular array
                                        attendee_emb = attendee_data

                                    # Normalize for cosine similarity
                                    attendee_emb = attendee_emb.astype(np.float32)
                                    attendee_emb = attendee_emb / (np.linalg.norm(attendee_emb) + 1e-10)
                                    
                                    max_sim = 0.55 # Matching threshold
                                    
                                    for label, centroid in centroids.items():
                                        sim = np.dot(attendee_emb, centroid)
                                        if sim > max_sim:
                                            max_sim = sim
                                            best_label = label
                                    
                                    if best_label is not None:
                                        cluster_id = cluster_map[best_label]
                                        logger.info(f"Match found! Attendee {attendee['email']} matched with cluster {best_label} (Sim: {max_sim:.4f})")
                                        
                                        # Link attendee to cluster
                                        execute_update("UPDATE attendees SET cluster_id = %s WHERE id = %s", (cluster_id, attendee['id']))
                                        has_matches = True
                                    else:
                                        logger.info(f"No match found for attendee {attendee['email']} (Best Sim: {max_sim:.4f} < 0.65)")
                                except Exception as e:
                                    logger.error(f"Error processing attendee {attendee['email']}: {e}")
                            else:
                                logger.warning(f"Embedding file not found for attendee {attendee['email']} at {full_emb_path}")

                        # Send notification whether match found or not
                        notification_service.send_attendee_processing_complete(
                            attendee['email'],
                            attendee['name'],
                            event_name,
                            f"https://events.digitalnexusai.com/ZAF/attendee/dashboard/attendee-{attendee['id']}?eventId={event_id}",
                            has_matches
                        )
            except Exception as e:
                logger.error(f"Failed to notify attendees: {e}")

        except Exception as e:
            logger.error(f"Training failed: {e}")
            execute_update("UPDATE training_jobs SET status = 'failed', error_message = %s WHERE id = %s", (str(e), training_job_id))
        finally:
            self.metrics["training_in_progress"] = False
            self.metrics["last_training_timestamp"] = datetime.now().isoformat()

    def match_attendees_to_clusters(self, event_id, labels, face_records, cluster_map):
        """Link attendees to discovered clusters based on embedding similarity"""
        try:
            logger.info("Matching attendees to clusters...")
            # 1. Calculate Cluster Centroids
            cluster_centroids = {}
            cluster_counts = {}
            
            for idx, label in enumerate(labels):
                if label not in cluster_centroids:
                    cluster_centroids[label] = np.zeros_like(face_records[idx]['embedding'])
                    cluster_counts[label] = 0
                cluster_centroids[label] += face_records[idx]['embedding']
                cluster_counts[label] += 1
                
            for label in cluster_centroids:
                cluster_centroids[label] /= cluster_counts[label]
                # Normalize centroid
                norm = np.linalg.norm(cluster_centroids[label])
                if norm > 0:
                    cluster_centroids[label] /= norm

            # 2. Get Attendees
            attendees = execute_query("SELECT id, face_embedding_path FROM attendees WHERE event_id = %s AND face_embedding_path IS NOT NULL", (event_id,))
            
            for attendee in attendees:
                full_path = os.path.join(BASE_DIR, attendee['face_embedding_path'])
                if not os.path.exists(full_path): continue
                
                try:
                    attendee_embedding = np.load(full_path)
                    # Normalize attendee embedding
                    attendee_norm = np.linalg.norm(attendee_embedding)
                    if attendee_norm > 0:
                        attendee_embedding /= attendee_norm
                        
                    best_match_label = None
                    min_dist = 0.6 # Strict threshold for identity matching
                    
                    for label, centroid in cluster_centroids.items():
                        dist = np.linalg.norm(attendee_embedding - centroid)
                        if dist < min_dist:
                            min_dist = dist
                            best_match_label = label
                            
                    if best_match_label is not None:
                        cluster_id = cluster_map[best_match_label]
                        execute_update("UPDATE attendees SET cluster_id = %s WHERE id = %s", (cluster_id, attendee['id']))
                        logger.info(f"Matched attendee {attendee['id']} to cluster {cluster_id}")
                    else:
                        pass
                        # logger.info(f"No match found for attendee {attendee['id']}")
                        
                except Exception as e:
                    logger.error(f"Error matching attendee {attendee['id']}: {e}")
                    
        except Exception as e:
             logger.error(f"Error in match_attendees_to_clusters: {e}")

# Singleton instance
training_service = TrainingService()
