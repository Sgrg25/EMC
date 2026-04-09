import os
import sys
import cv2
import logging
import numpy as np
from collections import Counter
from datetime import datetime
from concurrent.futures import ThreadPoolExecutor, as_completed
from typing import Any, Dict, List, Optional, Sequence, Tuple

# -------------------------------------------------------------------
# Path Alignment for Docker & Local Dev
# -------------------------------------------------------------------
current_dir = os.path.dirname(os.path.abspath(__file__)) # services/
root_dir = os.path.dirname(current_dir) # ai_api/ root
if root_dir not in sys.path:
    sys.path.insert(0, root_dir)

def resolve_imports():
    try:
        from database import execute_query, execute_insert, execute_update, execute_many
        from services.face_service import (
            face_service,
            DET_CONFIDENCE_MIN as DEFAULT_DET_CONFIDENCE_MIN,
            FACE_SIZE_MIN_PX as DEFAULT_FACE_SIZE_MIN_PX,
            BLUR_VARIANCE_MIN as DEFAULT_BLUR_VARIANCE_MIN,
            FACE_AREA_RATIO_MIN as DEFAULT_FACE_AREA_RATIO_MIN,
            FACE_ANGLE_MAX_DEG as DEFAULT_FACE_ANGLE_MAX_DEG,
        )
        from services.clustering_service import clustering_service, ClusteringConfigV2
        from services.notification_service import notification_service
        from config import BASE_DIR, EMBEDDING_DIM
        return (execute_query, execute_insert, execute_update, execute_many, 
                face_service, DEFAULT_DET_CONFIDENCE_MIN, DEFAULT_FACE_SIZE_MIN_PX, 
                DEFAULT_BLUR_VARIANCE_MIN, DEFAULT_FACE_AREA_RATIO_MIN, DEFAULT_FACE_ANGLE_MAX_DEG, 
                clustering_service, ClusteringConfigV2, notification_service, BASE_DIR, EMBEDDING_DIM)
    except ImportError:
        # Fallback for local dev where ai_api is a package
        from ai_api.database import execute_query, execute_insert, execute_update, execute_many
        from ai_api.services.face_service import (
            face_service,
            DET_CONFIDENCE_MIN as DEFAULT_DET_CONFIDENCE_MIN,
            FACE_SIZE_MIN_PX as DEFAULT_FACE_SIZE_MIN_PX,
            BLUR_VARIANCE_MIN as DEFAULT_BLUR_VARIANCE_MIN,
            FACE_AREA_RATIO_MIN as DEFAULT_FACE_AREA_RATIO_MIN,
            FACE_ANGLE_MAX_DEG as DEFAULT_FACE_ANGLE_MAX_DEG,
        )
        from ai_api.services.clustering_service import clustering_service, ClusteringConfigV2
        from ai_api.services.notification_service import notification_service
        from ai_api.config import BASE_DIR, EMBEDDING_DIM
        return (execute_query, execute_insert, execute_update, execute_many, 
                face_service, DEFAULT_DET_CONFIDENCE_MIN, DEFAULT_FACE_SIZE_MIN_PX, 
                DEFAULT_BLUR_VARIANCE_MIN, DEFAULT_FACE_AREA_RATIO_MIN, DEFAULT_FACE_ANGLE_MAX_DEG, 
                clustering_service, ClusteringConfigV2, notification_service, BASE_DIR, EMBEDDING_DIM)

(execute_query, execute_insert, execute_update, execute_many, 
 face_service, DEFAULT_DET_CONFIDENCE_MIN, DEFAULT_FACE_SIZE_MIN_PX, 
 DEFAULT_BLUR_VARIANCE_MIN, DEFAULT_FACE_AREA_RATIO_MIN, DEFAULT_FACE_ANGLE_MAX_DEG, 
 clustering_service, ClusteringConfigV2, notification_service, BASE_DIR, EMBEDDING_DIM) = resolve_imports()


# ---------------------------------------------------------------------------
# Configurable thresholds (all overridable via environment variables)
# ---------------------------------------------------------------------------
CLUSTERING_THRESHOLD                = float(os.getenv("CLUSTERING_THRESHOLD",            "0.40"))  # relaxed from 0.50
MERGE_THRESHOLD                     = float(os.getenv("MERGE_THRESHOLD",                 "0.40"))  # relaxed from 0.50
DBSCAN_EPS                          = float(os.getenv("DBSCAN_EPS",                      "0.65"))  # relaxed from 0.50
DBSCAN_MIN_SAMPLES                  = int(os.getenv("DBSCAN_MIN_SAMPLES",                "1"))     # relaxed from 2 (allows singletons)
NOISE_ASSIGNMENT_THRESHOLD          = float(os.getenv("NOISE_ASSIGNMENT_THRESHOLD",      "0.35"))  # relaxed from 0.55
KEEP_SINGLETON_CLUSTERS             = os.getenv("KEEP_SINGLETON_CLUSTERS",               "true").strip().lower() in {"1", "true", "yes", "on"}
ATTENDEE_MATCH_THRESHOLD            = float(os.getenv("ATTENDEE_MATCH_THRESHOLD",        "0.30"))  # relaxed from 0.35
MAX_EMBEDDINGS_IN_MEMORY            = int(os.getenv("MAX_EMBEDDINGS_IN_MEMORY",          "50000"))
MIN_FACE_CONFIDENCE                 = float(os.getenv("MIN_FACE_CONFIDENCE",             str(DEFAULT_DET_CONFIDENCE_MIN)))
MIN_FACE_SIZE_PX                    = 0       # disabled — no minimum size filter
MIN_FACE_QUALITY                    = float(os.getenv("MIN_FACE_QUALITY",                "0.03"))  # relaxed from 0.08
BLUR_VARIANCE_THRESHOLD             = 0.0     # disabled — blurry faces are kept
MIN_FACE_AREA_RATIO                 = float(os.getenv("MIN_FACE_AREA_RATIO",             str(DEFAULT_FACE_AREA_RATIO_MIN)))
DUPLICATE_FACE_SIMILARITY_THRESHOLD = float(os.getenv("DUPLICATE_FACE_SIMILARITY_THRESHOLD", "0.95"))
MAX_FACES_PER_IMAGE                 = int(os.getenv("MAX_FACES_PER_IMAGE",              "1024"))
BORDERLINE_ASSIGNMENT_THRESHOLD     = float(os.getenv("BORDERLINE_ASSIGNMENT_THRESHOLD", "0.22"))  # relaxed from 0.32

VALID_EMBEDDING_DIMS = {128, 512}
if EMBEDDING_DIM > 0:
    VALID_EMBEDDING_DIMS.add(int(EMBEDDING_DIM))

logger = logging.getLogger("training_service")


# ---------------------------------------------------------------------------
# Utility helpers
# ---------------------------------------------------------------------------

def _safe_float(value: Any, default: float = 0.0) -> float:
    try:
        return float(value)
    except (TypeError, ValueError):
        return default


def _coerce_bbox(
    face_data: Dict[str, Any], image_shape: Sequence[int]
) -> Optional[List[int]]:
    bbox = face_data.get("bbox")
    if bbox is None or len(bbox) != 4:
        return None
    try:
        x, y, w, h = [int(round(float(v))) for v in bbox]
    except (TypeError, ValueError):
        return None
    if w <= 0 or h <= 0:
        return None
    image_h, image_w = image_shape[:2]
    x1 = max(0, x);           y1 = max(0, y)
    x2 = min(image_w, x + w); y2 = min(image_h, y + h)
    if x2 <= x1 or y2 <= y1:
        return None
    return [x1, y1, x2 - x1, y2 - y1]


def _extract_face_crop(
    face_data: Dict[str, Any], image: np.ndarray
) -> Tuple[Optional[np.ndarray], Optional[List[int]]]:
    bbox = _coerce_bbox(face_data, image.shape)
    if bbox is None:
        return None, None
    x, y, w, h = bbox
    crop = image[y:y + h, x:x + w]
    return (None, None) if crop.size == 0 else (crop, bbox)


def compute_blur_variance(face_crop: np.ndarray) -> float:
    if face_crop is None or face_crop.size == 0:
        return 0.0
    if face_crop.ndim == 3 and face_crop.shape[2] >= 3:
        gray = cv2.cvtColor(face_crop, cv2.COLOR_BGR2GRAY)
    elif face_crop.ndim == 2:
        gray = face_crop
    else:
        return 0.0
    return float(cv2.Laplacian(gray, cv2.CV_64F).var())


def validate_embedding(embedding: Any) -> Optional[np.ndarray]:
    if embedding is None:
        return None
    try:
        arr = np.asarray(embedding, dtype=np.float32).reshape(-1)
    except (TypeError, ValueError):
        return None
    if arr.size == 0 or arr.size not in VALID_EMBEDDING_DIMS:
        return None
    if not np.all(np.isfinite(arr)):
        return None
    norm = float(np.linalg.norm(arr))
    return None if norm <= 1e-10 else arr / norm


# ---------------------------------------------------------------------------
# Two-tier face classification: core / borderline / rejected
# ---------------------------------------------------------------------------

def _classify_face_for_clustering(
    face_data: Dict[str, Any], image: np.ndarray
) -> Tuple[Optional[Dict[str, Any]], str]:
    """
    Three-way classification:
      - Returns (prepared_face, "core")      — high quality, drives clustering
      - Returns (prepared_face, "borderline") — blurry/angled but valid embedding, assigned post-clustering
      - Returns (None, reason)                — truly invalid, discarded
    """
    confidence = _safe_float(face_data.get("confidence"), 0.0)
    if confidence < MIN_FACE_CONFIDENCE:
        return None, "low_confidence"

    face_crop, bbox = _extract_face_crop(face_data, image)
    if face_crop is None or bbox is None:
        return None, "invalid_bbox"

    # Unpack bbox dimensions
    _, _, width, height = bbox

    # Face size check disabled — small faces are passed through

    image_area = max(image.shape[0] * image.shape[1], 1)
    face_area_ratio = float(width * height) / float(image_area)
    if face_area_ratio < MIN_FACE_AREA_RATIO:
        return None, "small_relative_face"

    quality = _safe_float(face_data.get("quality", face_data.get("quality_score")), 0.0)
    if quality < MIN_FACE_QUALITY:
        return None, "low_quality"

    normalized_embedding = validate_embedding(face_data.get("embedding"))
    if normalized_embedding is None:
        return None, "invalid_embedding"

    blur_variance = compute_blur_variance(face_crop)

    # Determine if the face is angled (beyond threshold)
    # face_data["angle"] is a dict {"yaw", "pitch", "roll"} from face_service
    angle_data = face_data.get("angle", {})
    if isinstance(angle_data, dict):
        yaw = abs(_safe_float(angle_data.get("yaw"), 0.0))
        roll = abs(_safe_float(angle_data.get("roll"), 0.0))
        max_angle = max(yaw, roll)
    else:
        max_angle = abs(_safe_float(angle_data, 0.0))
    threshold = DEFAULT_FACE_ANGLE_MAX_DEG if DEFAULT_FACE_ANGLE_MAX_DEG else 55.0
    is_angled = max_angle > threshold

    # Build the prepared face record
    prepared = {
        "embedding":     normalized_embedding.astype(np.float32),
        "bbox":          bbox,
        "confidence":    confidence,
        "quality":       quality,
        "blur_variance": blur_variance,
        "area":          width * height,
        "area_ratio":    face_area_ratio,
    }

    # Blur check disabled — blurry faces are kept as core (not demoted to borderline)
    # Only angle is used to determine borderline status
    if is_angled:
        tier = "borderline"
    else:
        tier = "core"

    return prepared, tier


def classify_faces(
    detected_faces: Sequence[Dict[str, Any]], image: np.ndarray
) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]], Counter]:
    """
    Classify all detected faces into core, borderline, or rejected.
    Returns (core_faces, borderline_faces, rejection_counts).
    """
    core: List[Dict[str, Any]] = []
    borderline: List[Dict[str, Any]] = []
    rejected: Counter = Counter()

    for face in detected_faces:
        prepared, tier_or_reason = _classify_face_for_clustering(face, image)
        if prepared is None:
            rejected[tier_or_reason] += 1
        elif tier_or_reason == "borderline":
            borderline.append(prepared)
        else:
            core.append(prepared)

    return core, borderline, rejected


def remove_duplicate_faces(
    face_list: Sequence[Dict[str, Any]]
) -> List[Dict[str, Any]]:
    if len(face_list) <= 1:
        return list(face_list)
    kept: List[Dict[str, Any]] = []
    for face in sorted(
        face_list,
        key=lambda f: (
            _safe_float(f.get("quality")),
            f.get("area", 0),
            _safe_float(f.get("confidence")),
        ),
        reverse=True,
    ):
        emb = face["embedding"]
        if not any(
            float(np.dot(emb, k["embedding"])) > DUPLICATE_FACE_SIMILARITY_THRESHOLD
            for k in kept
        ):
            kept.append(face)
    return kept


def limit_faces(
    face_list: Sequence[Dict[str, Any]], max_faces: int = MAX_FACES_PER_IMAGE
) -> List[Dict[str, Any]]:
    ranked = sorted(
        face_list,
        key=lambda f: (
            f.get("area", 0),
            _safe_float(f.get("quality")),
            _safe_float(f.get("confidence")),
        ),
        reverse=True,
    )
    return ranked if max_faces <= 0 else ranked[:max_faces]


def preprocess_faces_for_clustering(
    detected_faces: Sequence[Dict[str, Any]],
    image: np.ndarray,
    max_faces: int = MAX_FACES_PER_IMAGE,
) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]], Dict[str, Any]]:
    """
    Full preprocessing pipeline. Returns (core_faces, borderline_faces, stats).
    """
    core, borderline, rejected = classify_faces(detected_faces, image)

    # Dedup and limit core faces
    core_deduped = remove_duplicate_faces(core)
    core_limited = limit_faces(core_deduped, max_faces=max_faces)

    # Dedup borderline faces separately
    borderline_deduped = remove_duplicate_faces(borderline)

    return core_limited, borderline_deduped, {
        "detected":            len(detected_faces),
        "core_after_filter":   len(core),
        "borderline_count":    len(borderline),
        "core_deduped":        len(core_deduped),
        "core_limited":        len(core_limited),
        "borderline_deduped":  len(borderline_deduped),
        "rejection_counts":    dict(rejected),
    }


# ---------------------------------------------------------------------------
# TrainingService
# ---------------------------------------------------------------------------

class TrainingService:
    def __init__(self):
        self.metrics = {
            "total_photos":            0,
            "total_faces":             0,
            "unique_identities":       0,
            "completion_status":       "0%",
            "last_training_timestamp": None,
            "training_in_progress":    False,
        }

    def _cleanup_previous_training_data(self, event_id: int):
        execute_update(
            "DELETE FROM faces WHERE photo_id IN (SELECT id FROM photos WHERE event_id = %s)",
            (event_id,),
        )
        execute_update("UPDATE attendees SET cluster_id = NULL WHERE event_id = %s", (event_id,))
        execute_update("DELETE FROM people_clusters WHERE event_id = %s", (event_id,))

    def _persist_clusters_and_faces(
        self,
        event_id:     int,
        labels:       np.ndarray,
        face_records: List[Dict],
        centroids:    Dict[int, np.ndarray],
    ) -> Dict[int, int]:
        from services.clustering_service import ClusteringServiceV2

        valid_indices = [i for i, label in enumerate(labels) if int(label) >= 0]
        if not valid_indices:
            return {}

        # Best-quality thumbnail per cluster
        cluster_thumbnails: Dict[int, Dict] = {}
        for i in valid_indices:
            lbl    = int(labels[i])
            record = face_records[i]
            if lbl not in cluster_thumbnails or record["quality"] > cluster_thumbnails[lbl]["quality"]:
                cluster_thumbnails[lbl] = record

        cluster_map: Dict[int, int] = {}
        for label in np.unique(labels[valid_indices]):
            lbl        = int(label)
            centroid   = centroids[lbl]
            face_count = int(np.sum(labels == label))

            cluster_id = execute_insert(
                "INSERT INTO people_clusters "
                "(event_id, cluster_name, thumbnail_photo_id, centroid, face_count) "
                "VALUES (%s, %s, %s, %s, %s)",
                (
                    event_id,
                    f"Person_{lbl + 1}",
                    cluster_thumbnails[lbl]["photo_id"],
                    centroid,
                    face_count,
                ),
            )
            cluster_map[lbl] = cluster_id

        # Bulk-insert faces
        face_insert_params = []
        for i in valid_indices:
            lbl      = int(labels[i])
            record   = face_records[i]
            x, y, w, h = record["bbox"]
            centroid = centroids.get(lbl)

            if centroid is not None:
                confidence_score = ClusteringServiceV2.compute_confidence(
                    record["embedding"], centroid
                )
            else:
                confidence_score = _safe_float(record.get("confidence"), 0.0) * 100.0

            face_insert_params.append((
                record["photo_id"],
                cluster_map[lbl],
                record["embedding"],
                x, y, w, h,
                confidence_score,
                record["quality"],
            ))

        if face_insert_params:
            execute_many(
                "INSERT INTO faces "
                "(photo_id, person_cluster_id, embedding, x, y, width, height, confidence, quality_score) "
                "VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)",
                face_insert_params,
            )

        return cluster_map

    def _assign_borderline_faces(
        self,
        borderline_records: List[Dict],
        centroids: Dict[int, np.ndarray],
        cluster_map: Dict[int, int],
    ) -> int:
        if not borderline_records or not centroids or not cluster_map:
            return 0

        from services.clustering_service import ClusteringServiceV2
        centroid_labels = list(centroids.keys())
        centroid_matrix = np.array([centroids[l] for l in centroid_labels], dtype=np.float32)

        assigned_count = 0
        face_insert_params = []

        for record in borderline_records:
            emb = record["embedding"]
            sims = np.dot(emb, centroid_matrix.T)
            best_idx = int(np.argmax(sims))
            best_sim = float(sims[best_idx])

            if best_sim >= BORDERLINE_ASSIGNMENT_THRESHOLD:
                best_label = centroid_labels[best_idx]
                db_cluster_id = cluster_map[best_label]
                x, y, w, h = record["bbox"]

                confidence_score = ClusteringServiceV2.compute_confidence(
                    emb, centroids[best_label]
                )

                face_insert_params.append((
                    record["photo_id"],
                    db_cluster_id,
                    emb,
                    x, y, w, h,
                    confidence_score,
                    record["quality"],
                ))
                assigned_count += 1

        if face_insert_params:
            execute_many(
                "INSERT INTO faces "
                "(photo_id, person_cluster_id, embedding, x, y, width, height, confidence, quality_score) "
                "VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)",
                face_insert_params,
            )

        return assigned_count

    def process_training_job(self, training_job_id: int, event_id: int):
        logger.info(f"Starting training job {training_job_id} for event {event_id}")
        self.metrics["training_in_progress"] = True

        try:
            execute_update("UPDATE events SET status = 'processing' WHERE id = %s", (event_id,))
            self._cleanup_previous_training_data(event_id)

            if not face_service.load_models():
                raise Exception("Failed to load face models")

            photos = execute_query(
                "SELECT id, file_path, storage_type FROM photos WHERE event_id = %s",
                (event_id,),
            )
            logger.info(f"Event {event_id}: found {len(photos) if photos else 0} photos in DB")
            if not photos:
                execute_update("UPDATE events SET status = 'completed' WHERE id = %s", (event_id,))
                return

            import boto3
            s3_client = boto3.client(
                "s3",
                region_name=os.getenv("AWS_REGION", "ap-south-1"),
                aws_access_key_id=os.getenv("AWS_ACCESS_KEY_ID"),
                aws_secret_access_key=os.getenv("AWS_SECRET_ACCESS_KEY"),
            )
            bucket_name = os.getenv("AWS_S3_BUCKET_NAME", "photo-cluster-frontend")

            def _load_photo(photo):
                storage_type = photo.get("storage_type", "local")
                img = None
                if storage_type == "s3":
                    try:
                        s3_key = photo["file_path"]
                        logger.info(f"Loading from S3: {s3_key}")
                        response = s3_client.get_object(Bucket=bucket_name, Key=s3_key)
                        arr = np.frombuffer(response["Body"].read(), np.uint8)
                        img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
                        if img is not None:
                            logger.info(f"S3 photo {photo['id']}: shape={img.shape}")
                        else:
                            logger.error(f"S3 photo {photo['id']}: cv2.imdecode returned None for key={s3_key}")
                    except Exception as e:
                        logger.error(f"S3 load failed for photo {photo['id']}: {e}")
                else:
                    path = os.path.join(BASE_DIR, photo["file_path"])
                    if os.path.exists(path):
                        img = cv2.imread(path)
                        if img is not None:
                            logger.info(f"Local photo {photo['id']}: shape={img.shape}")
                    else:
                        logger.error(f"Local photo {photo['id']}: file not found at {path}")
                return photo["id"], img

            loaded_photos: List[Tuple[int, np.ndarray]] = []
            with ThreadPoolExecutor(max_workers=min(8, len(photos))) as executor:
                futures = {executor.submit(_load_photo, p): p for p in photos}
                for future in as_completed(futures):
                    photo_id, img = future.result()
                    if img is not None:
                        loaded_photos.append((photo_id, img))

            logger.info(f"Event {event_id}: loaded {len(loaded_photos)}/{len(photos)} photos successfully")
            if not loaded_photos:
                logger.error(f"Event {event_id}: ALL photos failed to load — check S3 keys/credentials")
                execute_update("UPDATE training_jobs SET status = 'failed', error_message = 'No photos could be loaded from storage' WHERE id = %s", (training_job_id,))
                execute_update("UPDATE events SET status = 'failed' WHERE id = %s", (event_id,))
                return

            all_core_embeddings: List[np.ndarray] = []
            core_face_records:   List[Dict]        = []
            borderline_face_records: List[Dict]    = []

            for idx, (photo_id, img) in enumerate(loaded_photos):
                detected_faces = face_service.get_all_faces(img)
                core_faces, borderline_faces, stats = preprocess_faces_for_clustering(detected_faces, img)
                logger.info(f"Photo {idx+1}/{len(loaded_photos)} (id={photo_id}): "
                            f"detected={stats['detected']} core={stats['core_after_filter']} "
                            f"borderline={stats['borderline_count']} rejected={stats['rejection_counts']}")

                for face in core_faces:
                    all_core_embeddings.append(face["embedding"])
                    core_face_records.append({
                        "photo_id":   photo_id,
                        "embedding":  face["embedding"],
                        "bbox":       face["bbox"],
                        "confidence": face["confidence"],
                        "quality":    face["quality"],
                    })

                for face in borderline_faces:
                    borderline_face_records.append({
                        "photo_id":   photo_id,
                        "embedding":  face["embedding"],
                        "bbox":       face["bbox"],
                        "confidence": face["confidence"],
                        "quality":    face["quality"],
                    })

                progress = int((idx + 1) / len(loaded_photos) * 70)
                execute_update("UPDATE training_jobs SET progress = %s WHERE id = %s", (progress, training_job_id))

            del loaded_photos

            if all_core_embeddings:
                embeddings_array = np.array(all_core_embeddings, dtype=np.float32)
                clustering_config = ClusteringConfigV2(
                    edge_similarity_threshold  = CLUSTERING_THRESHOLD,
                    merge_similarity_threshold = MERGE_THRESHOLD,
                    dbscan_eps                 = DBSCAN_EPS,
                    dbscan_min_samples         = DBSCAN_MIN_SAMPLES,
                    keep_singletons            = KEEP_SINGLETON_CLUSTERS,
                    noise_assignment_threshold = NOISE_ASSIGNMENT_THRESHOLD,
                )

                labels, centroids = clustering_service.cluster_embeddings(embeddings_array, clustering_config)
                valid_cluster_labels = labels[labels >= 0]
                unique_identities = len(np.unique(valid_cluster_labels)) if len(valid_cluster_labels) > 0 else 0

                if unique_identities > 0 and centroids:
                    cluster_map = self._persist_clusters_and_faces(event_id, labels, core_face_records, centroids)
                    if borderline_face_records:
                        self._assign_borderline_faces(borderline_face_records, centroids, cluster_map)
                    self.match_attendees_to_clusters(event_id, cluster_map, centroids)

            execute_update("UPDATE training_jobs SET status = 'completed', progress = 100, completed_at = %s WHERE id = %s", (datetime.now(), training_job_id))
            execute_update("UPDATE events SET status = 'completed' WHERE id = %s", (event_id,))
            self._notify_organizer(event_id)
            self._notify_attendees(event_id)

        except Exception as e:
            logger.error(f"Training job failed: {e}", exc_info=True)
            execute_update("UPDATE training_jobs SET status = 'failed', error_message = %s WHERE id = %s", (str(e), training_job_id))
        finally:
            self.metrics["training_in_progress"] = False

    def match_attendees_to_clusters(self, event_id: int, cluster_map: Dict[int, int], centroids: Dict[int, np.ndarray]):
        attendees = execute_query("SELECT id, face_embedding FROM attendees WHERE event_id = %s AND face_embedding IS NOT NULL", (event_id,)) or []
        for attendee in attendees:
            emb = np.array(attendee["face_embedding"], dtype=np.float32)
            emb = emb / (np.linalg.norm(emb) + 1e-10)
            best_label, best_sim = None, -1.0
            for label, centroid in centroids.items():
                sim = float(np.dot(emb, centroid))
                if sim > best_sim:
                    best_sim, best_label = sim, label
            if best_label is not None and best_sim >= ATTENDEE_MATCH_THRESHOLD:
                execute_update("UPDATE attendees SET cluster_id = %s WHERE id = %s", (cluster_map[best_label], attendee["id"]))

    def _notify_organizer(self, event_id: int):
        rows = execute_query("SELECT e.name, u.email FROM events e JOIN users u ON e.created_by = u.id WHERE e.id = %s", (event_id,))
        if rows:
            notification_service.send_organizer_processing_complete(rows[0]["email"], rows[0]["name"], "https://events.digitalnexusai.com/organizer/dashboard")

    def _notify_attendees(self, event_id: int):
        event_res = execute_query("SELECT name FROM events WHERE id = %s", (event_id,))
        event_name = event_res[0]["name"] if event_res else "Event"
        attendees = execute_query("SELECT id, name, email, cluster_id FROM attendees WHERE event_id = %s", (event_id,))
        for attendee in (attendees or []):
            notification_service.send_attendee_processing_complete(
                attendee["email"], attendee["name"], event_name,
                f"https://events.digitalnexusai.com/attendee/dashboard/attendee-{attendee['id']}?eventId={event_id}",
                attendee.get("cluster_id") is not None
            )

training_service = TrainingService()
