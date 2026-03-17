import os
import cv2
import logging
import numpy as np
from datetime import datetime
from concurrent.futures import ThreadPoolExecutor, as_completed

from ai_api.database import execute_query, execute_insert, execute_update, execute_many
from ai_api.services.face_service import face_service
from ai_api.services.clustering_service import clustering_service, ClusteringConfig
from ai_api.services.notification_service import notification_service
from ai_api.config import BASE_DIR, CLUSTERING_THRESHOLD, MERGE_THRESHOLD, PRE_CLUSTERING_THRESHOLD

# Memory safety: maximum embeddings to hold in memory at once.
# 100K embeddings × 512 float32 ≈ 200MB, plus the O(n²) similarity matrix ≈ 40GB.
# Cap at 50K to keep the similarity matrix under ~10GB.
MAX_EMBEDDINGS_IN_MEMORY = int(os.getenv("MAX_EMBEDDINGS_IN_MEMORY", "50000"))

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

    def _cleanup_previous_training_data(self, event_id: int):
        """Reset event clustering state before a fresh training run."""
        execute_update(
            "DELETE FROM faces WHERE photo_id IN (SELECT id FROM photos WHERE event_id = %s)",
            (event_id,),
        )
        execute_update("UPDATE attendees SET cluster_id = NULL WHERE event_id = %s", (event_id,))
        execute_update("DELETE FROM people_clusters WHERE event_id = %s", (event_id,))

    def _persist_clusters_and_faces(self, event_id: int, labels: np.ndarray, face_records, centroids):
        """Persist clusters and detected faces for an event using bulk inserts."""
        cluster_map = {}
        cluster_thumbnails = {}

        for i, label in enumerate(labels):
            record = face_records[i]
            if label not in cluster_thumbnails or record['quality'] > cluster_thumbnails[label]['quality']:
                cluster_thumbnails[label] = record

        for label in np.unique(labels):
            cluster_name = f"Person_{int(label) + 1}"
            thumbnail_photo_id = cluster_thumbnails[int(label)]['photo_id']
            centroid = centroids[int(label)]

            cluster_id = execute_insert(
                "INSERT INTO people_clusters (event_id, cluster_name, thumbnail_photo_id, centroid, face_count) VALUES (%s, %s, %s, %s, %s)",
                (event_id, cluster_name, thumbnail_photo_id, centroid, int(np.sum(labels == label))),
            )
            cluster_map[int(label)] = cluster_id

        # Bug #26 fix: Bulk insert faces instead of one-by-one
        face_insert_params = []
        for i, label in enumerate(labels):
            cluster_id = cluster_map[int(label)]
            face_record = face_records[i]
            x, y, w, h = face_record['bbox']
            face_insert_params.append((
                face_record["photo_id"],
                cluster_id,
                face_record['embedding'],
                x, y, w, h,
                face_record['confidence'],
                face_record['quality'],
            ))

        if face_insert_params:
            execute_many(
                "INSERT INTO faces (photo_id, person_cluster_id, embedding, x, y, width, height, confidence, quality_score) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)",
                face_insert_params,
            )
            logger.info(f"Bulk-inserted {len(face_insert_params)} face records")

        return cluster_map

    def process_training_job(self, training_job_id: int, event_id: int):
        """Full training pipeline: Cleanup -> Detection -> Clustering -> Notification"""
        logger.info(f"Starting training job {training_job_id} for event {event_id}")
        self.metrics["training_in_progress"] = True
        
        try:
            # Update event status to processing
            execute_update("UPDATE events SET status = 'processing' WHERE id = %s", (event_id,))

            # 1. Cleanup old data
            self._cleanup_previous_training_data(event_id)
            
            # 2. Load models
            if not face_service.load_models():
                raise Exception("Failed to load face models")

            # 3. Get photos
            photos = execute_query("SELECT id, file_path, storage_type FROM photos WHERE event_id = %s", (event_id,))
            if not photos:
                logger.info("No photos to process.")
                execute_update("UPDATE training_jobs SET status = 'completed', progress = 100 WHERE id = %s", (training_job_id,))
                return

            all_embeddings = []
            face_records = []
            
            import boto3
            s3_client = boto3.client(
                's3',
                region_name=os.getenv('AWS_REGION', 'ap-south-1'),
                aws_access_key_id=os.getenv('AWS_ACCESS_KEY_ID'),
                aws_secret_access_key=os.getenv('AWS_SECRET_ACCESS_KEY')
            )
            bucket_name = os.getenv('AWS_S3_BUCKET_NAME', 'photo-cluster-frontend')

            # Bug #25 fix: Load photos in parallel using thread pool for I/O
            def _load_photo(photo):
                """Load a single photo from S3 or local disk. Returns (photo_id, img) or (photo_id, None)."""
                storage_type = photo.get('storage_type', 'local')
                img = None
                if storage_type == 's3':
                    try:
                        s3_key = photo['file_path']
                        response = s3_client.get_object(Bucket=bucket_name, Key=s3_key)
                        image_bytes = response['Body'].read()
                        img_array = np.frombuffer(image_bytes, np.uint8)
                        img = cv2.imdecode(img_array, cv2.IMREAD_COLOR)
                    except Exception as e:
                        logger.error(f"Failed to fetch S3 photo {photo['file_path']}: {e}")
                else:
                    photo_path = os.path.join(BASE_DIR, photo['file_path'])
                    if os.path.exists(photo_path):
                        img = cv2.imread(photo_path)
                return photo['id'], img

            # Phase 1: Parallel I/O loading
            loaded_photos = []  # (photo_id, img) pairs
            max_workers = min(8, len(photos))  # Cap at 8 threads
            with ThreadPoolExecutor(max_workers=max_workers) as executor:
                futures = {executor.submit(_load_photo, photo): photo for photo in photos}
                for future in as_completed(futures):
                    photo_id, img = future.result()
                    if img is not None:
                        loaded_photos.append((photo_id, img))

            logger.info(f"Loaded {len(loaded_photos)}/{len(photos)} photos from storage")

            # Phase 2: Sequential face detection (GPU-bound, can't parallelize safely)
            for idx, (photo_id, img) in enumerate(loaded_photos):
                detected_faces = face_service.get_all_faces(img)
                
                for face_data in detected_faces:
                    embedding = face_data['embedding']
                    all_embeddings.append(embedding)
                    face_records.append({
                        "photo_id": photo_id,
                        "embedding": embedding,
                        "bbox": face_data['bbox'],
                        "confidence": face_data['confidence'],
                        "quality": face_data.get('quality', 0.0)
                    })
                
                # Update progress
                progress = int((idx + 1) / len(loaded_photos) * 70)  # Detection = 0-70%
                execute_update("UPDATE training_jobs SET progress = %s WHERE id = %s",
                    (progress, training_job_id))

                # Bug #29 fix: Memory guard — stop if too many embeddings
                if len(all_embeddings) > MAX_EMBEDDINGS_IN_MEMORY:
                    logger.error(
                        f"Memory safety limit reached: {len(all_embeddings)} embeddings exceed "
                        f"MAX_EMBEDDINGS_IN_MEMORY={MAX_EMBEDDINGS_IN_MEMORY}. "
                        f"The O(n²) similarity matrix would require ~{(len(all_embeddings)**2 * 4) / (1024**3):.1f}GB RAM. "
                        f"Increase MAX_EMBEDDINGS_IN_MEMORY env var or reduce event size."
                    )
                    raise Exception(
                        f"Event has too many faces ({len(all_embeddings)}). "
                        f"Maximum supported: {MAX_EMBEDDINGS_IN_MEMORY}. "
                        f"Consider splitting into smaller events."
                    )
            
            # Free loaded images to reclaim memory before clustering
            del loaded_photos

            logger.info(f"Detection complete: {len(face_records)} faces from {len(photos)} photos")
            
            # 4. Clustering and persistence
            unique_identities = 0
            cluster_map = {}
            centroids = {}
            if len(all_embeddings) > 0:
                embeddings_array = np.array(all_embeddings, dtype=np.float32)
                # Bug #30 fix: Wire up PRE_CLUSTERING_THRESHOLD for pre-filtering
                clustering_config = ClusteringConfig(
                    edge_similarity_threshold=CLUSTERING_THRESHOLD,
                    merge_similarity_threshold=MERGE_THRESHOLD,
                    pre_cluster_threshold=PRE_CLUSTERING_THRESHOLD,
                )
                labels, centroids = clustering_service.cluster_embeddings(embeddings_array, clustering_config)

                logger.info(f"Clustering produced {len(np.unique(labels))} clusters")
                unique_identities = len(np.unique(labels))

                execute_update("UPDATE training_jobs SET progress = 85 WHERE id = %s", (training_job_id,))

                cluster_map = self._persist_clusters_and_faces(
                    event_id=event_id,
                    labels=labels,
                    face_records=face_records,
                    centroids=centroids,
                )

                # 4b. Match attendees to clusters with cosine similarity
                self.match_attendees_to_clusters(event_id, cluster_map, centroids)

            # 5. Success update
            execute_update(
                "UPDATE training_jobs SET status = 'completed', progress = 100, clusters_formed = %s, completed_at = %s WHERE id = %s",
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
                        f"https://events.digitalnexusai.com/organizer/dashboard"
                    )
                    
                    # Notify the specified owner if they are different from the creator
                    if owner_email and owner_email != creator_email:
                        notification_service.send_organizer_processing_complete(
                            owner_email,
                            event_name,
                            f"https://events.digitalnexusai.com/organizer/dashboard"
                        )
            except Exception as e:
                logger.error(f"Failed to notify organizer: {e}")

            # 7. Notify Attendees
            try:
                # Re-fetch event name
                event_name = "Your Event"
                event_res = execute_query("SELECT name FROM events WHERE id = %s", (event_id,))
                if event_res: event_name = event_res[0]['name']

                # Get attendees with their face embeddings from pgvector
                attendees = execute_query(
                    "SELECT id, name, email, cluster_id FROM attendees WHERE event_id = %s",
                    (event_id,)
                )
                
                if attendees:
                    logger.info(f"Sending completion notifications to {len(attendees)} attendees")
                    for attendee in attendees:
                        has_matches = attendee.get('cluster_id') is not None

                        # Send notification whether match found or not
                        notification_service.send_attendee_processing_complete(
                            attendee['email'],
                            attendee['name'],
                            event_name,
                            f"https://events.digitalnexusai.com/attendee/dashboard/attendee-{attendee['id']}?eventId={event_id}",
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

    def match_attendees_to_clusters(self, event_id, cluster_map, centroids):
        """Link attendees to discovered clusters using cosine similarity."""
        try:
            logger.info("Matching attendees to clusters...")

            if not centroids:
                return

            match_threshold = float(os.getenv("ATTENDEE_MATCH_THRESHOLD", str(CLUSTERING_THRESHOLD)))

            # 2. Get attendees with embeddings stored in pgvector
            attendees = execute_query(
                "SELECT id, face_embedding FROM attendees WHERE event_id = %s AND face_embedding IS NOT NULL",
                (event_id,)
            )
            
            for attendee in attendees:
                try:
                    attendee_embedding = np.array(attendee['face_embedding'], dtype=np.float32)
                    attendee_embedding = attendee_embedding / (np.linalg.norm(attendee_embedding) + 1e-10)

                    best_match_label = None
                    max_similarity = -1.0

                    for label, centroid in centroids.items():
                        similarity = float(np.dot(attendee_embedding, centroid))
                        if similarity > max_similarity:
                            max_similarity = similarity
                            best_match_label = label

                    if best_match_label is not None and max_similarity >= match_threshold:
                        cluster_id = cluster_map[best_match_label]
                        execute_update("UPDATE attendees SET cluster_id = %s WHERE id = %s", (cluster_id, attendee['id']))
                        logger.info(
                            f"Matched attendee {attendee['id']} to cluster {cluster_id} with similarity {max_similarity:.4f}"
                        )
                        
                except Exception as e:
                    logger.error(f"Error matching attendee {attendee['id']}: {e}")
                    
        except Exception as e:
            logger.error(f"Error in match_attendees_to_clusters: {e}")

# Singleton instance
training_service = TrainingService()
