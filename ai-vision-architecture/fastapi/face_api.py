from fastapi import APIRouter, UploadFile, File, HTTPException, Form, BackgroundTasks
from fastapi.responses import StreamingResponse
import asyncio
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from pydantic import BaseModel
from typing import List, Dict, Optional
from datetime import datetime
import cv2
import torch
import torch.nn.functional as F
import numpy as np
from PIL import Image
import pickle
import os
import logging
import shutil
import uuid
import json
import random
import string
import zipfile
import io
import subprocess
import mysql.connector
from sklearn.cluster import DBSCAN
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import silhouette_score, davies_bouldin_score, calinski_harabasz_score

# Industry-grade face recognition: InsightFace (ArcFace + RetinaFace)
try:
    from insightface.app import FaceAnalysis
    HAS_INSIGHTFACE = True
except ImportError:
    logging.warning("InsightFace not available - falling back to facenet-pytorch")
    HAS_INSIGHTFACE = False

# Legacy fallback
try:
    from facenet_pytorch import MTCNN, InceptionResnetV1
    HAS_FACENET = True
except ImportError:
    HAS_FACENET = False

# Import database utilities
try:
    from database import execute_query, execute_insert, execute_update, test_connection, get_connection
    from db_connection_checker import execute_query_safely, execute_update_safely
    has_database = True
except ImportError:
    logging.warning("Database module not available - using in-memory state")
    execute_query = None
    execute_insert = None
    execute_update = None
    test_connection = None
    execute_query_safely = None
    execute_update_safely = None
    has_database = False

# Import model manager
try:
    from model_manager import ensure_models_available, load_model_with_retry, get_device
    has_model_manager = True
except ImportError:
    logging.warning("Model manager not available - using default loading")
    ensure_models_available = None
    load_model_with_retry = None
    get_device = None
    has_model_manager = False

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger("face_api")

# Create router with /face prefix
router = APIRouter(prefix="/face", tags=["face"])

@router.get("/ping")
def ping():
    return {"message": "pong", "timestamp": str(datetime.now())}

@router.get("/favicon.ico", include_in_schema=False)
async def favicon():
    return JSONResponse(status_code=204)

@router.delete("/events/{event_id}")
async def delete_event(event_id: int):
    """
    Delete an event and all associated data (photos, embeddings, database records)
    """
    if not has_database:
        raise HTTPException(status_code=503, detail="Database not available")
    
    logger.info(f"Deletion requested for event {event_id}")
    
    try:
        # 1. Verify event exists
        events = execute_query("SELECT * FROM events WHERE id = %s", (event_id,))
        if not events:
            raise HTTPException(status_code=404, detail="Event not found")
            
        # 2. Delete physical files
        BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        
        # Delete photos (uploads/event_{id})
        uploads_path = os.path.join(BASE_DIR, 'uploads', f'event_{event_id}')
        if os.path.exists(uploads_path):
            try:
                shutil.rmtree(uploads_path)
                logger.info(f"Deleted uploads directory: {uploads_path}")
            except Exception as e:
                logger.error(f"Failed to delete uploads directory: {e}")

        # Delete embeddings (cleanup individual files referenced in DB)
        old_faces = execute_query(
            """SELECT f.embedding_path 
            FROM faces f 
            JOIN photos p ON f.photo_id = p.id 
            WHERE p.event_id = %s AND f.embedding_path IS NOT NULL""",
            (event_id,)
        )
        if old_faces:
             for face in old_faces:
                path = face.get('embedding_path')
                if path:
                    full_path = os.path.join(BASE_DIR, path)
                    if os.path.exists(full_path):
                        try:
                            os.remove(full_path)
                        except:
                            pass
        
        # Delete downloads (zip files)
        downloads_path = os.path.join(BASE_DIR, 'downloads', f'event_{event_id}')
        if os.path.exists(downloads_path):
             try:
                shutil.rmtree(downloads_path)
                logger.info(f"Deleted downloads directory: {downloads_path}")
             except Exception as e:
                logger.error(f"Failed to delete downloads directory: {e}")
        
        # 3. Delete from Database
        # Due to ON DELETE CASCADE on foreign keys, deleting the event record 
        # should automatically delete related photos, faces, clusters, and attendees
        execute_update("DELETE FROM events WHERE id = %s", (event_id,))
        logger.info(f"Deleted event {event_id} from database")
        
        return {"status": "success", "message": f"Event {event_id} and all data deleted"}

    except Exception as e:
        logger.error(f"Error deleting event {event_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# ---- InsightFace (primary, industry-grade) ----
face_app = None          # InsightFace FaceAnalysis app
USING_INSIGHTFACE = False

# ---- Legacy facenet-pytorch (fallback only) ----
svm_model = None
label_encoder = None
mtcnn = None
resnet = None
device = None
MODELS_LOADED = False

def load_face_models():
    """Load face recognition models lazily.
    
    Priority: InsightFace (ArcFace 512-dim + RetinaFace) > facenet-pytorch (128-dim)
    InsightFace is the industry standard used by Google Photos, Apple Photos, etc.
    """
    global face_app, USING_INSIGHTFACE
    global svm_model, label_encoder, mtcnn, resnet, device, MODELS_LOADED
    
    if MODELS_LOADED:
        return True
    
    # ============================================================
    # TRY 1: InsightFace (ArcFace + RetinaFace) — Industry Grade
    # ============================================================
    if HAS_INSIGHTFACE:
        try:
            logger.info("Loading InsightFace (ArcFace + RetinaFace)...")
            use_gpu = torch.cuda.is_available()
            
            providers = ['CUDAExecutionProvider', 'CPUExecutionProvider'] if use_gpu else ['CPUExecutionProvider']
            face_app = FaceAnalysis(
                name="buffalo_l",
                providers=providers
            )
            # det_size=(640,640) is optimal for event photos
            face_app.prepare(ctx_id=0 if use_gpu else -1, det_size=(640, 640))
            
            USING_INSIGHTFACE = True
            MODELS_LOADED = True
            logger.info(f"InsightFace loaded successfully (GPU={use_gpu})")
            logger.info("Using ArcFace (512-dim embeddings) + RetinaFace detector")
            return True
        except Exception as e:
            logger.warning(f"InsightFace failed to load: {e}. Falling back to facenet-pytorch.")
            face_app = None
            USING_INSIGHTFACE = False
    
    # ============================================================
    # TRY 2: facenet-pytorch (MTCNN + InceptionResnetV1) — Legacy
    # ============================================================
    if not HAS_FACENET:
        logger.error("Neither InsightFace nor facenet-pytorch available!")
        return False
    
    try:
        logger.info("Loading facenet-pytorch (legacy fallback)...")
        
        # Load SVM model and label encoder if they exist
        svm_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "face_recognition_model.pkl")
        label_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "label_encoder.pkl")
        
        if os.path.exists(svm_path):
            with open(svm_path, "rb") as f:
                svm_model = pickle.load(f)
        
        if os.path.exists(label_path):
            with open(label_path, "rb") as f:
                label_encoder = pickle.load(f)
        
        # Get device
        if has_model_manager:
            device = get_device()
        else:
            device = torch.device("cuda:0" if torch.cuda.is_available() else "cpu")
        
        # Load MTCNN
        mtcnn = MTCNN(
            image_size=160,
            margin=20,
            min_face_size=20,
            thresholds=[0.6, 0.7, 0.7],
            factor=0.709,
            post_process=True,
            device=device
        )
        
        # Load InceptionResnetV1
        resnet = InceptionResnetV1(pretrained="vggface2").eval().to(device)
        
        logger.info("facenet-pytorch models loaded (legacy 128-dim embeddings)")
        MODELS_LOADED = True
        return True
    except Exception as e:
        logger.error(f"Face recognition models not loaded: {e}")
        return False

# -----------------------------
# Utility functions
# -----------------------------
def assess_face_quality(face_image):
    """
    Assess face quality based on multiple metrics
    Returns quality score between 0 and 1
    """
    # Convert PIL image to numpy array if needed
    if hasattr(face_image, 'convert'):
        face_array = np.array(face_image.convert('RGB'))
    else:
        face_array = face_image
    
    # Check face size
    height, width = face_array.shape[:2]
    size_score = min(1.0, min(height, width) / 80.0)  # Minimum 80x80 pixels
    
    # Check blur using Laplacian variance
    gray = cv2.cvtColor(face_array, cv2.COLOR_RGB2GRAY)
    laplacian_var = cv2.Laplacian(gray, cv2.CV_64F).var()
    blur_score = min(1.0, laplacian_var / 500.0)  # Normalize to 0-1
    
    # Check lighting using histogram analysis
    hist = cv2.calcHist([gray], [0], None, [256], [0, 256])
    hist = hist.flatten() / hist.sum()
    entropy = -np.sum(hist * np.log2(hist + 1e-10))
    lighting_score = min(1.0, entropy / 8.0)  # Normalize entropy
    
    # Combine scores
    quality_score = (size_score * 0.3 + blur_score * 0.4 + lighting_score * 0.3)
    
    return quality_score

def get_embedding(face_tensor):
    """Get embedding from face tensor, with error handling"""
    global resnet, device
    
    if resnet is None:
        logger.error("Resnet model not loaded")
        return None
        
    try:
        with torch.no_grad():
            # Ensure tensor is on the correct device
            if device is not None:
                face_tensor = face_tensor.to(device)
                
            embedding = resnet(face_tensor.unsqueeze(0))
        return embedding.cpu().numpy().reshape(-1)
    except Exception as e:
        logger.error(f"Error generating embedding: {e}")
        return None

def generate_robust_embedding(face_tensor, face_image):
    """
    Generate multiple embeddings with augmentation and average them
    
    Args:
        face_tensor: Tensor from MTCNN (160x160x3)
        face_image: Original PIL image of the face
        
    Returns:
        Averaged embedding vector
    """
    global resnet, device
    
    if resnet is None:
        logger.error("Resnet model not loaded")
        return None
    
    embeddings = []
    
    try:
        # Original embedding
        with torch.no_grad():
            orig_embedding = resnet(face_tensor.unsqueeze(0).to(device))
            embeddings.append(orig_embedding)
        
        # Create augmented versions
        # 1. Slight brightness adjustment
        bright_tensor = torch.clamp(face_tensor + 0.05, 0, 1)
        with torch.no_grad():
            bright_embedding = resnet(bright_tensor.unsqueeze(0).to(device))
            embeddings.append(bright_embedding)
        
        # 2. Slight contrast adjustment
        contrast_tensor = torch.clamp((face_tensor - 0.5) * 1.1 + 0.5, 0, 1)
        with torch.no_grad():
            contrast_embedding = resnet(contrast_tensor.unsqueeze(0).to(device))
            embeddings.append(contrast_embedding)
        
        # 3. Slight noise
        noise = torch.randn_like(face_tensor) * 0.01
        noisy_tensor = torch.clamp(face_tensor + noise, 0, 1)
        with torch.no_grad():
            noisy_embedding = resnet(noisy_tensor.unsqueeze(0).to(device))
            embeddings.append(noisy_embedding)
        
        # 4. Horizontal flip (if face is reasonably frontal)
        flipped_tensor = torch.flip(face_tensor, dims=[2])
        with torch.no_grad():
            flipped_embedding = resnet(flipped_tensor.unsqueeze(0).to(device))
            embeddings.append(flipped_embedding)
        
        # Average all embeddings
        avg_embedding = torch.stack(embeddings).mean(dim=0)
        
        # Normalize the averaged embedding
        avg_embedding = torch.nn.functional.normalize(avg_embedding, p=2, dim=1)
        
        return avg_embedding.cpu().numpy().reshape(-1)
        
    except Exception as e:
        logger.error(f"Error generating robust embedding: {e}")
        # Fall back to single embedding
        return get_embedding(face_tensor)

# -----------------------------
# Advanced Clustering Functions
# -----------------------------

def calculate_intra_cluster_similarity(embeddings, labels):
    """Calculate average similarity within each cluster"""
    unique_labels = np.unique(labels)
    intra_similarities = []
    
    for label in unique_labels:
        mask = labels == label
        cluster_embeddings = embeddings[mask]
        
        if len(cluster_embeddings) > 1:
            # Calculate pairwise similarities
            similarities = np.dot(cluster_embeddings, cluster_embeddings.T)
            # Get upper triangle (excluding diagonal)
            upper_tri = similarities[np.triu_indices_from(similarities, k=1)]
            intra_similarities.append(np.mean(upper_tri))
    
    return np.mean(intra_similarities) if intra_similarities else 0

def calculate_inter_cluster_distance(embeddings, labels):
    """Calculate average distance between clusters"""
    unique_labels = np.unique(labels)
    inter_distances = []
    
    for i, label_i in enumerate(unique_labels):
        for j in range(i + 1, len(unique_labels)):
            label_j = unique_labels[j]
            
            # Get cluster centroids
            mask_i = labels == label_i
            mask_j = labels == label_j
            
            centroid_i = np.mean(embeddings[mask_i], axis=0)
            centroid_j = np.mean(embeddings[mask_j], axis=0)
            
            # Normalize centroids
            centroid_i = centroid_i / np.linalg.norm(centroid_i)
            centroid_j = centroid_j / np.linalg.norm(centroid_j)
            
            # Calculate distance
            distance = 1 - np.dot(centroid_i, centroid_j)
            inter_distances.append(distance)
    
    return np.mean(inter_distances) if inter_distances else 0


def chinese_whispers_clustering(similarity_matrix, threshold=0.55, iterations=30):
    """
    Chinese Whispers graph-based clustering — industry standard for production face clustering.
    
    Optimized version with vectorized graph construction and robust voting.
    """
    n = len(similarity_matrix)
    if n == 0:
        return np.array([])
    if n == 1:
        return np.array([0])
        
    labels = np.arange(n)
    
    # Vectorized adjacency list construction
    # We find indices where similarity > threshold
    # Since it's a similarity matrix, it's symmetric. 
    # We use the full matrix to easily build adjacency lists.
    logger.info(f"Chinese Whispers: Building graph for {n} nodes (threshold={threshold})...")
    
    # Optimization: Use np.where on the whole matrix to get all edges
    rows, cols = np.where(similarity_matrix > threshold)
    
    # Filter out self-loops (diagonal)
    mask = rows != cols
    rows = rows[mask]
    cols = cols[mask]
    
    # Build adjacency list
    neighbors = [[] for _ in range(n)]
    for i, j in zip(rows, cols):
        neighbors[i].append((j, similarity_matrix[i, j]))
    
    logger.info(f"Chinese Whispers: Graph built with {len(rows)} directed edges")
    
    for iteration in range(iterations):
        order = np.random.permutation(n)
        changes = 0
        
        for node in order:
            if not neighbors[node]:
                continue
            
            # Count weighted votes from neighbors
            label_weights = {}
            for neighbor, weight in neighbors[node]:
                lbl = labels[neighbor]
                label_weights[lbl] = label_weights.get(lbl, 0) + weight
            
            if not label_weights:
                continue
            
            # Find the max weight
            max_w = -1
            best_labels = []
            
            for lbl, w in label_weights.items():
                if w > max_w:
                    max_w = w
                    best_labels = [lbl]
                elif abs(w - max_w) < 1e-9: # Tie-breaking
                    best_labels.append(lbl)
            
            # Use random choice for ties to prevent oscillations
            best_label = random.choice(best_labels) if len(best_labels) > 1 else best_labels[0]
            
            if labels[node] != best_label:
                labels[node] = best_label
                changes += 1
        
        if changes == 0:
            logger.info(f"Chinese Whispers converged at iteration {iteration + 1}")
            break
        
        logger.info(f"Iteration {iteration + 1}: {changes} nodes changed labels")
            
    # Relabel to sequential
    unique = np.unique(labels)
    remap = {old: new for new, old in enumerate(unique)}
    labels = np.array([remap[l] for l in labels])
    
    logger.info(f"Chinese Whispers: {len(unique)} clusters discovered from {n} nodes")
    return labels


def estimate_face_pose_quality(face_obj):
    """
    Estimate face pose quality from InsightFace landmarks.
    
    Uses the 5-point facial landmarks (left eye, right eye, nose, 
    left mouth corner, right mouth corner) to estimate frontality.
    
    Returns:
        pose_score: 0.0 (extreme profile) to 1.0 (perfectly frontal)
    """
    try:
        landmarks = face_obj.kps  # 5x2 array from InsightFace
        if landmarks is None or len(landmarks) < 5:
            return 0.5  # Unknown pose, assume moderate
        
        left_eye = landmarks[0]
        right_eye = landmarks[1]
        nose = landmarks[2]
        left_mouth = landmarks[3]
        right_mouth = landmarks[4]
        
        # Eye midpoint
        eye_center = (left_eye + right_eye) / 2
        
        # Check nose position relative to eye center
        # In a frontal face, nose should be close to the midpoint
        eye_width = np.linalg.norm(right_eye - left_eye)
        if eye_width < 1:
            return 0.3
        
        nose_offset = abs(nose[0] - eye_center[0]) / eye_width
        
        # Mouth symmetry
        mouth_center = (left_mouth + right_mouth) / 2
        mouth_offset = abs(mouth_center[0] - eye_center[0]) / eye_width
        
        # Combined pose score (lower offset = more frontal)
        # nose_offset: 0 = frontal, 0.5+ = profile
        frontal_score = max(0, 1.0 - nose_offset * 2.0)
        symmetry_score = max(0, 1.0 - mouth_offset * 2.0)
        
        pose_score = 0.7 * frontal_score + 0.3 * symmetry_score
        return float(np.clip(pose_score, 0.0, 1.0))
        
    except Exception:
        return 0.5  # Default moderate score


def iterative_refinement(embeddings, labels, similarity_matrix, max_passes=3):
    """
    Run multiple passes of verification + cleanup until clusters stabilize.
    
    Google Photos-style iterative refinement: keep refining until 
    no more faces are being moved between clusters.
    
    Args:
        embeddings: Normalized face embeddings
        labels: Current cluster labels
        similarity_matrix: Precomputed cosine similarity matrix
        max_passes: Maximum number of refinement passes
    
    Returns:
        Refined cluster labels
    """
    for pass_num in range(max_passes):
        old_labels = labels.copy()
        
        # Verification pass
        labels = final_verification_pass(embeddings, labels, similarity_matrix)
        
        # Singleton cleanup
        labels = cleanup_single_face_clusters(embeddings, labels, similarity_matrix)
        
        # Check convergence
        changes = np.sum(old_labels != labels)
        logger.info(f"Refinement pass {pass_num + 1}: {changes} label changes")
        
        if changes == 0:
            logger.info(f"Refinement converged after {pass_num + 1} passes")
            break
    
    return labels


def gpu_cosine_similarity_matrix(embeddings, batch_size=1000):
    """
    Compute cosine similarity matrix using GPU if available
    """
    try:
        import torch
        import torch.nn.functional as F
        
        device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
        logger.info(f"Computing similarity matrix on device: {device}")
        
        embeddings_tensor = torch.tensor(embeddings, device=device, dtype=torch.float32)
        
        # Normalize embeddings
        embeddings_norm = F.normalize(embeddings_tensor, p=2, dim=1)
        
        # Compute similarity matrix in batches to avoid OOM
        n = len(embeddings)
        similarity_matrix = torch.zeros((n, n), device=device)
        
        for i in range(0, n, batch_size):
            batch_end = min(i + batch_size, n)
            batch = embeddings_norm[i:batch_end]
            
            # Compute similarities for this batch
            similarities = torch.mm(batch, embeddings_norm.t())
            similarity_matrix[i:batch_end] = similarities
        
        return similarity_matrix.cpu().numpy()
    except Exception as e:
        logger.warning(f"GPU computation failed, falling back to CPU: {e}")
        # Fallback to CPU computation
        similarity_matrix = np.dot(embeddings, embeddings.T)
        return similarity_matrix

def select_best_k(metrics):
    """Select best K using weighted combination of metrics"""
    # Handle empty metrics case
    if not metrics or len(metrics) == 0:
        logger.warning("No valid metrics found for K selection. Using default K=2")
        return 2
    
    best_k = 2
    best_score = -float('inf')
    
    for k, scores in metrics.items():
        # Normalize scores
        silhouette = scores['silhouette']  # Higher is better
        davies_bouldin = scores['davies_bouldin']  # Lower is better
        calinski = scores['calinski_harabasz']  # Higher is better
        intra_sim = scores['intra_cluster_similarity']  # Higher is better
        inter_dist = scores['inter_cluster_distance']  # Higher is better
        
        # Weighted combination
        weighted_score = (
            0.3 * silhouette +
            0.2 * (1 / (1 + davies_bouldin)) +  # Convert to higher-is-better
            0.2 * (calinski / 1000) +  # Normalize
            0.2 * intra_sim +
            0.1 * inter_dist
        )
        
        if weighted_score > best_score:
            best_score = weighted_score
            best_k = k
    
    return best_k

def split_low_cohesion_cluster(cluster_embeddings, indices, labels, similarity_matrix):
    """Split clusters with low cohesion using spectral clustering"""
    n_faces = len(cluster_embeddings)
    
    if n_faces < 4:  # Too small to split
        return labels
    
    # Determine number of sub-clusters based on similarity distribution
    eigenvalues = np.linalg.eigvalsh(similarity_matrix)
    n_subclusters = min(np.sum(eigenvalues > 0.8) + 1, n_faces // 2)
    
    if n_subclusters > 1:
        from sklearn.cluster import SpectralClustering
        
        # Use spectral clustering on similarity matrix
        spectral = SpectralClustering(
            n_clusters=n_subclusters,
            affinity='precomputed',
            random_state=42
        )
        
        # Convert similarity to affinity (0-1 range)
        affinity = (similarity_matrix + 1) / 2
        sub_labels = spectral.fit_predict(affinity)
        
        # Update main labels
        max_label = labels.max()
        for i, sub_label in enumerate(sub_labels):
            if sub_label > 0:
                labels[indices[i]] = max_label + sub_label
    
    return labels

def validate_clusters_with_similarity(embeddings, labels, similarity_matrix):
    """Validate each cluster using cosine similarity distribution
    
    VERY CONSERVATIVE - only split if cluster is extremely problematic
    """
    unique_labels = np.unique(labels)
    validated_labels = labels.copy()
    
    for label in unique_labels:
        mask = labels == label
        indices = np.where(mask)[0]
        
        # Only split very large clusters (>= 20 faces) to avoid over-splitting
        if len(indices) < 20:
            continue
        
        # Get intra-cluster similarities
        cluster_sims = similarity_matrix[np.ix_(indices, indices)]
        
        # Calculate similarity statistics
        upper_triangle = cluster_sims[np.triu_indices_from(cluster_sims, k=1)]
        mean_sim = np.mean(upper_triangle)
        std_sim = np.std(upper_triangle)
        min_sim = np.min(upper_triangle)
        median_sim = np.median(upper_triangle)
        
        # Adaptive thresholds based on embedding model
        # ArcFace (512-dim) has different similarity distributions than facenet (128-dim)
        if USING_INSIGHTFACE:
            mean_thresh, median_thresh = 0.35, 0.40
        else:
            mean_thresh, median_thresh = 0.45, 0.50
        
        if mean_sim < mean_thresh and median_sim < median_thresh:
            # Cluster has very low cohesion - needs splitting
            logger.info(f"Cluster {label} has very low cohesion (mean={mean_sim:.3f}, median={median_sim:.3f}, min={min_sim:.3f}), splitting...")
            validated_labels = split_low_cohesion_cluster(
                embeddings[mask], 
                indices, 
                validated_labels,
                cluster_sims
            )
    
    return validated_labels

def merge_oversplit_clusters(embeddings, labels, similarity_matrix, similarity_threshold=0.82):
    """Merge clusters that are very similar (likely same person)
    
    VERY CONSERVATIVE approach - only merge if absolutely certain
    """
    unique_labels = np.unique(labels)
    cluster_centroids = {}
    cluster_sizes = {}
    
    # Calculate high-quality centroids
    for label in unique_labels:
        mask = labels == label
        cluster_embeddings = embeddings[mask]
        cluster_sizes[label] = len(cluster_embeddings)
        
        # Use trimmed mean to reduce outlier influence
        if len(cluster_embeddings) > 2:
            # Sort by distance to mean and remove top/bottom 10%
            mean_embedding = np.mean(cluster_embeddings, axis=0)
            distances = np.linalg.norm(cluster_embeddings - mean_embedding, axis=1)
            sorted_indices = np.argsort(distances)
            trim_size = max(1, len(cluster_embeddings) // 10)
            trimmed_embeddings = cluster_embeddings[sorted_indices[trim_size:-trim_size]]
            centroid = np.mean(trimmed_embeddings, axis=0)
        else:
            centroid = np.mean(cluster_embeddings, axis=0)
        
        centroid = centroid / np.linalg.norm(centroid)
        cluster_centroids[label] = centroid
    
    # Find mergeable clusters with VERY STRICT validation
    merge_pairs = []
    for i, label_i in enumerate(unique_labels):
        for j in range(i + 1, len(unique_labels)):
            label_j = unique_labels[j]
            
            # Calculate centroid similarity - Moderate Threshold
            sim = np.dot(cluster_centroids[label_i], cluster_centroids[label_j])
            
            # Require high centroid similarity (0.72)
            if sim > similarity_threshold:
                # Additional verification: check pairwise similarities
                mask_i = labels == label_i
                mask_j = labels == label_j
                
                indices_i = np.where(mask_i)[0]
                indices_j = np.where(mask_j)[0]
                
                # Sample ALL faces (not just 10) for thorough validation
                sample_i = indices_i
                sample_j = indices_j
                
                # Check cross-cluster similarities using precomputed matrix
                cross_sims = similarity_matrix[np.ix_(sample_i, sample_j)]
                avg_cross_sim = np.mean(cross_sims)
                max_cross_sim = np.max(cross_sims)
                median_cross_sim = np.median(cross_sims)
                min_cross_sim = np.min(cross_sims)
                std_cross_sim = np.std(cross_sims)
                
                # Adaptive thresholds based on embedding model
                if USING_INSIGHTFACE:
                    # ArcFace cross-validation thresholds (more spread similarity)
                    avg_thresh, median_thresh = 0.62, 0.58
                    min_thresh, std_thresh = 0.50, 0.15
                else:
                    # facenet cross-validation thresholds (original)
                    avg_thresh, median_thresh = 0.78, 0.76
                    min_thresh, std_thresh = 0.70, 0.10
                
                if (avg_cross_sim > avg_thresh and 
                    median_cross_sim > median_thresh and 
                    min_cross_sim > min_thresh and 
                    std_cross_sim < std_thresh):
                    merge_pairs.append((label_i, label_j, sim))
                    logger.info(f"Will merge cluster {label_j} into {label_i} (centroid={sim:.3f}, "
                              f"avg={avg_cross_sim:.3f}, median={median_cross_sim:.3f}, "
                              f"min={min_cross_sim:.3f}, std={std_cross_sim:.3f})")
    
    # Perform merging (sort by similarity to merge most similar first)
    for label_i, label_j, _ in sorted(merge_pairs, key=lambda x: x[2], reverse=True):
        # Check if label_j hasn't been merged already
        if np.any(labels == label_j):
            labels[labels == label_j] = label_i
    
    logger.info(f"Merged {len(merge_pairs)} cluster pairs (STRICT MODE)")
    return labels

def final_verification_pass(embeddings, labels, similarity_matrix):
    """Final pass to verify each face is in the correct cluster
    
    Balanced approach - only reassign if there's clear evidence
    """
    n_faces = len(embeddings)
    verified_labels = labels.copy()
    changes = 0
    
    for i in range(n_faces):
        current_label = labels[i]
        current_cluster_size = np.sum(labels == current_label)
        
        # Get similarities to all clusters
        cluster_similarities = {}
        
        for label in np.unique(labels):
            mask = labels == label
            cluster_indices = np.where(mask)[0]
            
            if len(cluster_indices) == 0:
                continue
            
            # Calculate similarity to cluster members using precomputed matrix
            sims_to_cluster = similarity_matrix[i, cluster_indices]
            
            # Use robust statistics - focus on top matches
            sorted_sims = np.sort(sims_to_cluster)
            top_n = min(5, len(sims_to_cluster))
            
            cluster_similarities[label] = {
                'mean': np.mean(sims_to_cluster),
                'median': np.median(sims_to_cluster),
                'max': np.max(sims_to_cluster),
                'min': np.min(sims_to_cluster),
                'top_3_mean': np.mean(sorted_sims[-min(3, len(sims_to_cluster)):]),
                'top_5_mean': np.mean(sorted_sims[-top_n:]),
                'cluster_size': len(cluster_indices)
            }
        
        # Check if current assignment is optimal
        best_label = current_label
        current_score = cluster_similarities[current_label]['top_5_mean']
        current_median = cluster_similarities[current_label]['median']
        best_score = current_score
        
        for label, sims in cluster_similarities.items():
            if label == current_label:
                continue
                
            score = sims['top_5_mean']
            max_sim = sims['max']
            median_sim = sims['median']
            mean_sim = sims['mean']
            
            # STRICTER reassignment criteria to prevent false merges:
            # Require STRONG evidence to move a face to different cluster
            
            score_improvement = score - current_score
            median_improvement = median_sim - current_median
            
            should_reassign = False
            
            # Adaptive reassignment criteria based on embedding model
            if USING_INSIGHTFACE:
                score_delta, median_delta = 0.08, 0.04
                max_sim_thresh, median_sim_thresh = 0.80, 0.60
            else:
                score_delta, median_delta = 0.10, 0.05
                max_sim_thresh, median_sim_thresh = 0.90, 0.75
            
            # Only reassign if there's very strong evidence:
            # 1. Significantly better top-5 score AND better median
            if score > best_score + score_delta and median_sim > current_median + median_delta:
                should_reassign = True
            # 2. OR extremely high maximum similarity with strong median
            elif max_sim > max_sim_thresh and median_sim > median_sim_thresh and score >= current_score:
                should_reassign = True
            
            if should_reassign:
                best_label = label
                best_score = score
        
        if best_label != current_label:
            verified_labels[i] = best_label
            changes += 1
    
    logger.info(f"Final verification: {changes} faces reassigned to better matching clusters")
    return verified_labels

def cleanup_single_face_clusters(embeddings, labels, similarity_matrix):
    """Merge single-face clusters into nearest cluster
    
    Conservative approach - only merge if there's strong similarity
    """
    unique_labels, counts = np.unique(labels, return_counts=True)
    single_face_clusters = unique_labels[counts == 1]
    
    if len(single_face_clusters) == 0:
        return labels
    
    logger.info(f"Cleaning up {len(single_face_clusters)} single-face clusters")
    
    for single_cluster in single_face_clusters:
        face_idx = np.where(labels == single_cluster)[0][0]
        
        # Find most similar cluster
        best_cluster = single_cluster
        best_similarity = -1
        best_max_similarity = -1
        best_median_similarity = -1
        
        for other_cluster in unique_labels:
            if other_cluster == single_cluster or counts[unique_labels == other_cluster][0] == 1:
                continue
            
            # Get similarities to faces in other cluster
            other_indices = np.where(labels == other_cluster)[0]
            similarities = similarity_matrix[face_idx, other_indices]
            avg_similarity = np.mean(similarities)
            max_similarity = np.max(similarities)
            median_similarity = np.median(similarities)
            
            # Adaptive thresholds based on embedding model
            if USING_INSIGHTFACE:
                avg_thresh, median_thresh = 0.50, 0.45
            else:
                avg_thresh, median_thresh = 0.65, 0.60
            
            if avg_similarity > best_similarity and avg_similarity > avg_thresh and median_similarity > median_thresh:
                best_similarity = avg_similarity
                best_max_similarity = max_similarity
                best_median_similarity = median_similarity
                best_cluster = other_cluster
        
        if best_cluster != single_cluster:
            labels[face_idx] = best_cluster
            logger.debug(f"Merged single-face cluster into cluster {best_cluster} "
                        f"(avg_sim={best_similarity:.3f}, median_sim={best_median_similarity:.3f}, max_sim={best_max_similarity:.3f})")
    
    merged_count = len(single_face_clusters) - np.sum(np.unique(labels, return_counts=True)[1] == 1)
    logger.info(f"Merged {merged_count} single-face clusters into existing clusters")
    return labels

def pre_clustering_grouping(embeddings, similarity_matrix, similarity_threshold=0.90):
    """Group very similar faces before main clustering to reduce over-splitting
    
    This function identifies faces that are extremely similar (likely same person in
    similar poses/lighting) and groups them together before the main clustering step.
    Uses very high threshold (0.90) to only group near-identical faces.
    
    Args:
        embeddings: Normalized face embeddings
        similarity_matrix: Precomputed similarity matrix
        similarity_threshold: Very high threshold for grouping (default 0.90)
        
    Returns:
        labels: Initial group labels (-1 for ungrouped faces)
    """
    n_faces = len(embeddings)
    labels = np.full(n_faces, -1)  # -1 means ungrouped
    current_group = 0
    
    # Process faces in order of average similarity (most similar first)
    avg_similarities = np.mean(similarity_matrix, axis=1)
    sorted_indices = np.argsort(-avg_similarities)  # Sort descending
    
    for idx in sorted_indices:
        if labels[idx] != -1:  # Already grouped
            continue
        
        # Find all faces very similar to this one (strict threshold)
        similar_faces = np.where(similarity_matrix[idx] > similarity_threshold)[0]
        
        # Must have at least one other very similar face to form a group
        if len(similar_faces) < 2:
            continue
        
        # Check if any of these faces are already grouped
        existing_groups = labels[similar_faces]
        existing_groups = existing_groups[existing_groups != -1]
        
        if len(existing_groups) > 0:
            # Join the most common existing group
            target_group = np.bincount(existing_groups).argmax()
            labels[idx] = target_group
            # Also add all similar faces to this group
            for face_idx in similar_faces:
                if labels[face_idx] == -1:
                    labels[face_idx] = target_group
        else:
            # Create new group
            labels[idx] = current_group
            for face_idx in similar_faces:
                if face_idx != idx and labels[face_idx] == -1:
                    labels[face_idx] = current_group
            current_group += 1
    
    n_groups = len(np.unique(labels[labels != -1]))
    n_ungrouped = np.sum(labels == -1)
    logger.info(f"Pre-clustering grouping: {n_groups} tight groups formed, {n_ungrouped} faces ungrouped")
    
    return labels

def trigger_completion_email(event_id: int):
    """Fetch organizer and attendees details and trigger completion notification emails"""
    try:
        if not execute_query:
            return

        # 1. NOTIFY ORGANIZER
        # Fetch organizer email and event name
        organizer_data = execute_query(
            "SELECT u.email, e.name FROM events e JOIN users u ON e.created_by = u.id WHERE e.id = %s",
            (event_id,)
        )
        
        if not organizer_data or not organizer_data[0].get('email'):
            logger.warning(f"Could not find organizer email for event {event_id}")
        else:
            organizer_email = organizer_data[0]['email']
            event_name = organizer_data[0]['name']
            
            # Construct organizer dashboard URL
            organizer_dashboard_url = f"http://localhost:5173/ZAF/organizer/event/{event_id}/dashboard"
            
            # Path to organizer node service
            organizer_service_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "completion_service.js")
            
            # Start organizer process in background
            subprocess.Popen([
                "node", organizer_service_path,
                organizer_email,
                event_name,
                organizer_dashboard_url
            ])
            logger.info(f"✅ Organizer completion notification process started for {organizer_email}")

        # 2. NOTIFY ATTENDEES
        attendees = execute_query(
            "SELECT id, name, email FROM attendees WHERE event_id = %s",
            (event_id,)
        )
        
        if attendees:
            event_name = organizer_data[0]['name'] if organizer_data else "Your Recent Event"
            attendee_service_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "attendee_notification.js")
            
            for attendee in attendees:
                if not attendee.get('email'):
                    continue
                
                attendee_name = attendee.get('name', 'Attendee')
                attendee_email = attendee['email']
                attendee_id = attendee['id']
                
                # Construct attendee dashboard URL
                attendee_dashboard_url = f"http://localhost:5173/ZAF/attendee/dashboard/attendee-{attendee_id}?eventId={event_id}"
                attendee_dashboard_url = f"http://localhost:5173/ZAF/attendee/dashboard/attendee-{attendee_id}?eventId={event_id}"
                
                # Start attendee process in background
                subprocess.Popen([
                    "node", attendee_service_path,
                    attendee_email,
                    attendee_name,
                    event_name,
                    attendee_dashboard_url
                ])
                logger.info(f"✅ Attendee notification process started for {attendee_email}")
        else:
            logger.info(f"No attendees found to notify for event {event_id}")
        
    except Exception as e:
        logger.error(f"❌ Failed to trigger completion notifications: {e}")


def process_training_job(training_job_id: int, event_id: int):
    """
    Background task to process face detection and clustering for a training job
    
    Args:
        training_job_id: ID of the training job in database
        event_id: Event ID to process photos for
    """
    logger.info(f"Starting training job {training_job_id} for event {event_id}")
    
    # Immediate progress update to show training has started
    try:
        execute_update(
            "UPDATE training_jobs SET status = %s, progress = %s WHERE id = %s",
            ('in_progress', 1, training_job_id)
        )
        logger.info("Training job status updated to in_progress")
    except Exception as e:
        logger.error(f"Failed to update training job status: {e}")
    
    try:
        # STEP 1: Clean up old training data before starting new training
        logger.info(f"Cleaning up old faces and clusters for event {event_id}")
        
        BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        
        # Get all old faces to delete their embedding files
        old_faces = execute_query(
            """SELECT f.embedding_path 
            FROM faces f 
            JOIN photos p ON f.photo_id = p.id 
            WHERE p.event_id = %s AND f.embedding_path IS NOT NULL""",
            (event_id,)
        )
        
        # Delete old embedding files from disk
        deleted_embeddings = 0
        if old_faces:
            for face in old_faces:
                embedding_path = face.get('embedding_path')
                if embedding_path:
                    full_path = os.path.join(BASE_DIR, embedding_path)
                    if os.path.exists(full_path):
                        try:
                            os.remove(full_path)
                            deleted_embeddings += 1
                        except Exception as e:
                            logger.warning(f"Failed to delete embedding file {full_path}: {e}")
        
        logger.info(f"Deleted {deleted_embeddings} old embedding files")
        
        # Delete old faces from database
        execute_update(
            """DELETE f FROM faces f 
            JOIN photos p ON f.photo_id = p.id 
            WHERE p.event_id = %s""",
            (event_id,)
        )
        
        # Delete old people_clusters from database
        execute_update(
            "DELETE FROM people_clusters WHERE event_id = %s",
            (event_id,)
        )
        
        logger.info(f"Cleaned up old faces and clusters for event {event_id}")
        
        # Update training job to show cleanup is done
        execute_update(
            "UPDATE training_jobs SET status = %s, progress = %s WHERE id = %s",
            ('in_progress', 5, training_job_id)
        )
        
        # STEP 2: Ensure models are loaded
        logger.info("Loading face recognition models...")
        if not load_face_models():
            error_msg = "Failed to load face recognition models"
            logger.error(error_msg)
            if execute_update:
                execute_update(
                    "UPDATE training_jobs SET status = %s, error_message = %s WHERE id = %s",
                    ('failed', error_msg, training_job_id)
                )
            return
        
        logger.info("Models loaded successfully, starting face detection...")
        
        # Update progress to show models are loaded
        execute_update(
            "UPDATE training_jobs SET progress = %s WHERE id = %s",
            (10, training_job_id)
        )
        
        # Get all photos for this event
        photos = execute_query(
            "SELECT id, file_path, original_filename FROM photos WHERE event_id = %s ORDER BY id",
            (event_id,)
        )
        
        if not photos:
            logger.warning(f"No photos found for event {event_id}")
            execute_update(
                "UPDATE training_jobs SET status = %s, completed_at = %s WHERE id = %s",
                ('completed', datetime.now(), training_job_id)
            )
            return
        
        total_photos = len(photos)
        faces_detected = 0
        photos_processed = 0
        all_embeddings = []
        face_records = []  # Store face data for later insertion
        
        BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        
        # Process each photo
        for idx, photo in enumerate(photos):
            try:
                # Extract folder name from file path
                # file_path format: uploads/event_1/folder_name/image.jpg
                file_path_parts = photo['file_path'].replace('\\', '/').split('/')
                folder_name = file_path_parts[2] if len(file_path_parts) > 2 else 'unknown'
                
                # Load image
                photo_path = os.path.join(BASE_DIR, photo['file_path'])
                if not os.path.exists(photo_path):
                    logger.warning(f"Photo not found: {photo_path}")
                    continue
                
                # Log folder being processed (only on first photo from each folder)
                if idx == 0 or (idx > 0 and folder_name != file_path_parts[2]):
                    logger.info(f"Processing folder: {folder_name}")
                
                # ====================================================
                # FACE DETECTION + EMBEDDING (InsightFace vs Legacy)
                # ====================================================
                if USING_INSIGHTFACE:
                    # InsightFace: single call gives bbox, landmarks, embedding, det_score
                    img_cv2 = cv2.imread(photo_path)
                    if img_cv2 is None:
                        logger.warning(f"CV2 failed to load: {photo_path}")
                        continue
                    
                    faces = face_app.get(img_cv2)
                    
                    for face_obj in faces:
                        det_score = float(face_obj.det_score)
                        
                        # RetinaFace is more reliable, so 0.5 confidence is sufficient
                        if det_score < 0.5:
                            continue
                        
                        bbox = face_obj.bbox.astype(int)
                        x1, y1, x2, y2 = bbox
                        bbox_width = x2 - x1
                        bbox_height = y2 - y1
                        
                        # RetinaFace handles small faces well, 40x40 is sufficient
                        if bbox_width < 40 or bbox_height < 40:
                            continue
                        
                        # Quality check on the face crop
                        face_crop_bgr = img_cv2[max(0,y1):y2, max(0,x1):x2]
                        if face_crop_bgr.size == 0:
                            continue
                        
                        face_crop_rgb = cv2.cvtColor(face_crop_bgr, cv2.COLOR_BGR2RGB)
                        face_crop_pil = Image.fromarray(face_crop_rgb)
                        quality_score = assess_face_quality(face_crop_pil)
                        
                        # Relaxed quality threshold — ArcFace is robust to lower quality
                        if quality_score < 0.3:
                            logger.debug(f"Skipping low quality face (score: {quality_score:.2f})")
                            continue
                        
                        # Face pose estimation — skip extreme profiles
                        # Extreme profile faces produce unreliable embeddings
                        pose_score = estimate_face_pose_quality(face_obj)
                        if pose_score < 0.15:
                            logger.debug(f"Skipping extreme profile face (pose_score: {pose_score:.2f})")
                            continue
                        
                        # ArcFace embedding (512-dim, already normalized)
                        embedding = face_obj.embedding
                        if embedding is None:
                            continue
                        
                        # Normalize (InsightFace may not always normalize)
                        norm = np.linalg.norm(embedding)
                        if norm > 0:
                            embedding = embedding / norm
                        
                        # Combined quality = detection confidence + image quality + pose
                        combined_quality = (det_score * 0.3 + quality_score * 0.3 + pose_score * 0.4)
                        
                        face_records.append({
                            'photo_id': photo['id'],
                            'x': int(x1),
                            'y': int(y1),
                            'width': int(bbox_width),
                            'height': int(bbox_height),
                            'confidence': det_score,
                            'quality_score': float(combined_quality),
                            'pose_score': float(pose_score),
                            'embedding': embedding,
                            'folder_name': folder_name,
                            'original_filename': photo.get('original_filename', '')
                        })
                        
                        all_embeddings.append(embedding)
                        faces_detected += 1
                
                else:
                    # Legacy facenet-pytorch path
                    img = Image.open(photo_path)
                    boxes, probs = mtcnn.detect(img)
                    
                    if boxes is not None and probs is not None:
                        for box, prob in zip(boxes, probs):
                            if prob < 0.9:
                                continue
                            
                            x1, y1, x2, y2 = [int(b) for b in box]
                            bbox_width = x2 - x1
                            bbox_height = y2 - y1
                            
                            if bbox_width < 60 or bbox_height < 60:
                                continue
                            
                            face_crop = img.crop((x1, y1, x2, y2))
                            quality_score = assess_face_quality(face_crop)
                            if quality_score < 0.5:
                                continue
                            
                            face_tensor = mtcnn(face_crop)
                            if face_tensor is None:
                                continue
                            
                            embedding = generate_robust_embedding(face_tensor, face_crop)
                            if embedding is None:
                                continue
                            
                            face_records.append({
                                'photo_id': photo['id'],
                                'x': x1, 'y': y1,
                                'width': bbox_width, 'height': bbox_height,
                                'confidence': float(prob),
                                'quality_score': float(quality_score),
                                'embedding': embedding,
                                'folder_name': folder_name,
                                'original_filename': photo.get('original_filename', '')
                            })
                            all_embeddings.append(embedding)
                            faces_detected += 1
                
                photos_processed += 1
                
                # Update progress every 10 photos
                if photos_processed % 10 == 0 or photos_processed == total_photos:
                    progress = int((photos_processed / total_photos) * 100)
                    execute_update(
                        """UPDATE training_jobs 
                        SET photos_processed = %s, faces_detected = %s, progress = %s 
                        WHERE id = %s""",
                        (photos_processed, faces_detected, progress, training_job_id)
                    )
                    logger.info(f"Progress: {photos_processed}/{total_photos} photos, {faces_detected} faces detected")
                
            except Exception as e:
                logger.error(f"Error processing photo {photo['id']}: {e}", exc_info=True)
                continue
        
        logger.info(f"Face detection complete: {faces_detected} faces found in {photos_processed} photos")
        
        # ====================================================
        # CLUSTERING PIPELINE (with full post-processing)
        # ====================================================
        unique_identities = 0
        if len(all_embeddings) >= 2:
            logger.info("Starting face clustering...")
            try:
                embeddings_array = np.array(all_embeddings, dtype=np.float32)
                
                # Normalize embeddings for cosine distance
                from sklearn.preprocessing import normalize
                embeddings_normalized = normalize(embeddings_array, norm='l2')
                
                # Compute similarity matrix (GPU-accelerated if available)
                logger.info("Computing similarity matrix...")
                similarity_matrix = gpu_cosine_similarity_matrix(embeddings_normalized)
                
                # Convert cosine similarity to distance
                distance_matrix = 1 - similarity_matrix
                # Clip to avoid negative values from floating point
                distance_matrix = np.clip(distance_matrix, 0, 2)
                
                # ---------------------------------------------------
                # STEP 1: Primary Clustering
                # ---------------------------------------------------
                if USING_INSIGHTFACE:
                    # Chinese Whispers — the production algorithm for face clustering
                    # Used by dlib, Google Photos, and other industry systems
                    cw_threshold = 0.45  # Edge threshold for ArcFace embeddings
                    logger.info(f"Using Chinese Whispers clustering (threshold={cw_threshold})")
                    cluster_labels = chinese_whispers_clustering(
                        similarity_matrix, threshold=cw_threshold, iterations=40
                    )
                    
                    # Also run AgglomerativeClustering for ensemble validation
                    distance_matrix = 1 - similarity_matrix
                    distance_matrix = np.clip(distance_matrix, 0, 2)
                    
                    from sklearn.cluster import AgglomerativeClustering
                    agg_clustering = AgglomerativeClustering(
                        n_clusters=None,
                        distance_threshold=0.55,
                        metric='precomputed',
                        linkage='average'
                    )
                    agg_labels = agg_clustering.fit_predict(distance_matrix)
                    
                    # Ensemble cross-validation: check CW clusters for disagreements
                    # with Agglomerative. If members of a CW cluster are in different
                    # Agg clusters AND have low pairwise similarity, split them out.
                    splits = 0
                    for cw_label in np.unique(cluster_labels):
                        cw_mask = cluster_labels == cw_label
                        cw_indices = np.where(cw_mask)[0]
                        
                        if len(cw_indices) < 2:
                            continue
                        
                        # Check which Agg clusters these faces belong to
                        agg_labels_in_cw = agg_labels[cw_indices]
                        unique_agg_in_cw = np.unique(agg_labels_in_cw)
                        
                        if len(unique_agg_in_cw) <= 1:
                            continue  # Both algorithms agree
                        
                        # Disagreement — verify with pairwise similarities
                        for idx in cw_indices:
                            # Check similarity to other members of this CW cluster
                            other_indices = cw_indices[cw_indices != idx]
                            sims_to_others = similarity_matrix[idx, other_indices]
                            
                            # If max similarity to any cluster member is very low, eject
                            if np.max(sims_to_others) < 0.35:
                                cluster_labels[idx] = max(cluster_labels) + 1
                                splits += 1
                    
                    if splits > 0:
                        logger.info(f"Ensemble validation: ejected {splits} faces from mismatched clusters")
                    
                    # Relabel after ensemble correction
                    unique_raw = np.unique(cluster_labels)
                    remap = {old: new for new, old in enumerate(unique_raw)}
                    cluster_labels = np.array([remap[l] for l in cluster_labels])
                    
                    cw_clusters = len(np.unique(cluster_labels))
                    agg_clusters = len(np.unique(agg_labels))
                    logger.info(f"Ensemble: CW={cw_clusters} clusters, Agglomerative={agg_clusters} clusters")
                    
                else:
                    # Legacy facenet path — AgglomerativeClustering only
                    distance_matrix = 1 - similarity_matrix
                    distance_matrix = np.clip(distance_matrix, 0, 2)
                    
                    from sklearn.cluster import AgglomerativeClustering
                    clustering = AgglomerativeClustering(
                        n_clusters=None,
                        distance_threshold=0.40,
                        metric='precomputed',
                        linkage='average'
                    )
                    cluster_labels = clustering.fit_predict(distance_matrix)
                
                initial_clusters = len(np.unique(cluster_labels))
                logger.info(f"Initial clustering: {initial_clusters} clusters from {len(embeddings_normalized)} faces")
                
                # ---------------------------------------------------
                # STEP 2: Post-processing pipeline
                # ---------------------------------------------------
                
                # 2a. Validate clusters — split clusters with low cohesion
                logger.info("Running cluster validation (split low-cohesion)...")
                cluster_labels = validate_clusters_with_similarity(
                    embeddings_normalized, cluster_labels, similarity_matrix
                )
                after_validate = len(np.unique(cluster_labels))
                logger.info(f"After validation: {after_validate} clusters (was {initial_clusters})")
                
                # 2b. Merge over-split clusters
                if USING_INSIGHTFACE:
                    merge_threshold = 0.72
                else:
                    merge_threshold = 0.82
                
                logger.info(f"Running merge over-split clusters (threshold={merge_threshold})...")
                cluster_labels = merge_oversplit_clusters(
                    embeddings_normalized, cluster_labels, similarity_matrix,
                    similarity_threshold=merge_threshold
                )
                after_merge = len(np.unique(cluster_labels))
                logger.info(f"After merging: {after_merge} clusters (was {after_validate})")
                
                # 2c. Iterative refinement — run verification + cleanup
                # until labels stop changing (Google Photos approach)
                logger.info("Running iterative refinement (multi-pass)...")
                cluster_labels = iterative_refinement(
                    embeddings_normalized, cluster_labels, similarity_matrix,
                    max_passes=5  # Up to 5 passes until convergence
                )
                
                # 2d. Relabel to sequential (0, 1, 2, ...)
                unique_raw = np.unique(cluster_labels)
                label_remap = {old: new for new, old in enumerate(unique_raw)}
                cluster_labels = np.array([label_remap[l] for l in cluster_labels])
                
                # Final cluster count
                unique_clusters = np.unique(cluster_labels)
                unique_identities = len(unique_clusters)
                
                # Log cluster size distribution
                cluster_sizes = [np.sum(cluster_labels == c) for c in unique_clusters]
                logger.info(f"Cluster sizes: min={min(cluster_sizes)}, max={max(cluster_sizes)}, "
                          f"mean={np.mean(cluster_sizes):.1f}, median={np.median(cluster_sizes):.1f}")
                
                # Log quality metrics
                intra_sim = calculate_intra_cluster_similarity(embeddings_normalized, cluster_labels)
                inter_dist = calculate_inter_cluster_distance(embeddings_normalized, cluster_labels)
                logger.info(f"Quality: intra_cluster_similarity={intra_sim:.3f}, inter_cluster_distance={inter_dist:.3f}")
                
                logger.info(f"FINAL: {unique_identities} unique people identified from {len(embeddings_normalized)} faces")
                logger.info(f"Pipeline: {initial_clusters} → validate:{after_validate} → merge:{after_merge} → final:{unique_identities}")
                
                # ---------------------------------------------------
                # STEP 3: Save clusters to database
                # ---------------------------------------------------
                cluster_id_map = {}
                unique_cluster_labels = np.unique(cluster_labels)
                label_to_number = {label: i+1 for i, label in enumerate(unique_cluster_labels)}
                
                for cluster_label in unique_cluster_labels:
                    cluster_number = label_to_number[cluster_label]
                    cluster_db_id = execute_insert(
                        "INSERT INTO people_clusters (event_id, cluster_name) VALUES (%s, %s)",
                        (event_id, f"Person_{cluster_number}")
                    )
                    cluster_id_map[cluster_label] = cluster_db_id
                
                # Update face records with cluster assignments
                for i, face_record in enumerate(face_records):
                    cluster_label = cluster_labels[i]
                    face_record['cluster_id'] = cluster_id_map.get(cluster_label, None)
                
            except Exception as e:
                logger.error(f"Error during clustering: {e}", exc_info=True)
        
        # Insert all face records into database
        logger.info(f"Inserting {len(face_records)} face records into database...")
        for face in face_records:
            try:
                # Save embedding to file
                embedding_filename = f"embedding_{uuid.uuid4()}.npy"
                embedding_dir = os.path.join(BASE_DIR, "embeddings", f"event_{event_id}")
                os.makedirs(embedding_dir, exist_ok=True)
                embedding_path = os.path.join(embedding_dir, embedding_filename)
                
                # Save embedding as numpy file
                np.save(embedding_path, face['embedding'])
                relative_embedding_path = os.path.relpath(embedding_path, BASE_DIR)
                
                # Insert face record
                execute_insert(
                    """INSERT INTO faces 
                    (photo_id, person_cluster_id, x, y, width, height, confidence, embedding_path) 
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s)""",
                    (
                        face['photo_id'],
                        face.get('cluster_id'),
                        face['x'],
                        face['y'],
                        face['width'],
                        face['height'],
                        face['confidence'],
                        relative_embedding_path
                    )
                )
            except Exception as e:
                logger.error(f"Error inserting face record: {e}", exc_info=True)
                continue
        
        # Mark training job as completed
        execute_update(
            """UPDATE training_jobs 
            SET status = %s, progress = %s, photos_processed = %s, 
                faces_detected = %s, unique_identities = %s, completed_at = %s 
            WHERE id = %s""",
            ('completed', 100, photos_processed, faces_detected, unique_identities, datetime.now(), training_job_id)
        )
        
        logger.info(f"Training job {training_job_id} completed successfully")
        
        # ====================================================
        # STEP 4: Auto-match attendees to clusters
        # ====================================================
        try:
            match_attendees_to_clusters(event_id, all_embeddings, cluster_labels if len(all_embeddings) >= 2 else None, 
                                        cluster_id_map if len(all_embeddings) >= 2 else None)
        except Exception as e:
            logger.warning(f"Attendee matching failed (non-critical): {e}")
        
        # Trigger organizer notification email
        trigger_completion_email(event_id)
        
    except Exception as e:
        logger.error(f"Fatal error in training job {training_job_id}: {e}", exc_info=True)
        if execute_update:
            execute_update(
                "UPDATE training_jobs SET status = %s, error_message = %s WHERE id = %s",
                ('failed', str(e), training_job_id)
            )


def match_attendees_to_clusters(event_id, all_embeddings, cluster_labels, cluster_id_map):
    """
    Auto-match registered attendees to face clusters using their selfie embeddings.
    
    This allows automatic naming of clusters with attendee names instead of 
    generic 'Person_1', 'Person_2' labels.
    
    Args:
        event_id: Event ID
        all_embeddings: List of all face embeddings from the training job
        cluster_labels: Array of cluster labels for each embedding
        cluster_id_map: Mapping from cluster label to database cluster ID
    """
    if not has_database or not execute_query:
        return
    
    if cluster_labels is None or cluster_id_map is None:
        logger.info("No cluster data available for attendee matching")
        return
    
    # Get attendees with face embeddings
    attendees = execute_query(
        "SELECT id, name, face_embedding_path FROM attendees WHERE event_id = %s AND face_embedding_path IS NOT NULL",
        (event_id,)
    )
    
    if not attendees:
        logger.info(f"No attendees with selfies found for event {event_id}")
        return
    
    logger.info(f"Matching {len(attendees)} attendees against {len(np.unique(cluster_labels))} clusters...")
    
    embeddings_array = np.array(all_embeddings, dtype=np.float32)
    from sklearn.preprocessing import normalize
    embeddings_normalized = normalize(embeddings_array, norm='l2')
    
    # Compute cluster centroids
    cluster_centroids = {}
    for label in np.unique(cluster_labels):
        mask = cluster_labels == label
        cluster_embs = embeddings_normalized[mask]
        centroid = np.mean(cluster_embs, axis=0)
        centroid = centroid / np.linalg.norm(centroid)
        cluster_centroids[label] = centroid
    
    BASE_DIR_LOCAL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    
    # Similarity threshold for matching
    if USING_INSIGHTFACE:
        match_threshold = 0.45  # ArcFace threshold
    else:
        match_threshold = 0.60  # facenet threshold
    
    matched = 0
    for attendee in attendees:
        embedding_path = attendee.get('face_embedding_path')
        if not embedding_path:
            continue
        
        full_path = os.path.join(BASE_DIR_LOCAL, embedding_path)
        if not os.path.exists(full_path):
            logger.warning(f"Attendee embedding not found: {full_path}")
            continue
        
        try:
            attendee_embedding = np.load(full_path)
            attendee_embedding = attendee_embedding / np.linalg.norm(attendee_embedding)
            
            # Find best matching cluster
            best_cluster = None
            best_similarity = -1
            
            for label, centroid in cluster_centroids.items():
                sim = np.dot(attendee_embedding.flatten(), centroid.flatten())
                if sim > best_similarity:
                    best_similarity = sim
                    best_cluster = label
            
            if best_cluster is not None and best_similarity > match_threshold:
                db_cluster_id = cluster_id_map.get(best_cluster)
                if db_cluster_id:
                    attendee_name = attendee.get('name', f"Attendee_{attendee['id']}")
                    execute_update(
                        "UPDATE people_clusters SET cluster_name = %s WHERE id = %s",
                        (attendee_name, db_cluster_id)
                    )
                    matched += 1
                    logger.info(f"Matched attendee '{attendee_name}' to cluster {db_cluster_id} (similarity={best_similarity:.3f})")
            else:
                logger.debug(f"No strong match for attendee {attendee.get('name')} (best_sim={best_similarity:.3f})")
                
        except Exception as e:
            logger.warning(f"Error matching attendee {attendee.get('name')}: {e}")
            continue
    
    logger.info(f"Attendee matching complete: {matched}/{len(attendees)} attendees matched to clusters")

# -----------------------------
# Photo Clustering Data Models
# -----------------------------

class TrainingMetrics(BaseModel):
    """Training analytics metrics"""
    total_photos: int
    total_faces: int
    unique_identities: int
    completion_status: str
    last_training_timestamp: Optional[str] = None
    training_in_progress: bool

class FolderInfo(BaseModel):
    """Information about a photo folder"""
    id: str
    name: str
    date: str
    total_photos: int
    subfolders: List[Dict]

class PhotoInfo(BaseModel):
    """Information about a photo"""
    id: str
    url: str
    title: str
    tags: List[str]

class AttendeePhotos(BaseModel):
    """Photos matched to an attendee"""
    attendee_id: str
    attendee_name: str
    event_id: str
    event_name: str
    matched_photos: List[PhotoInfo]
    total_matches: int

# In-memory state for training metrics (fallback if DB not available)
training_metrics = {
    "total_photos": 0,
    "total_faces": 0,
    "unique_identities": 0,
    "completion_status": "0%",
    "last_training_timestamp": None,
    "training_in_progress": False
}

# -----------------------------
# API Endpoint
# -----------------------------
@router.post("/recognize")
async def recognize_face(file: UploadFile = File(...)):
    # Lazy load models on first use
    if not load_face_models():
        raise HTTPException(
            status_code=503,
            detail="Face recognition models not available"
        )
    
    # Check if models were properly loaded
    if mtcnn is None or resnet is None:
        raise HTTPException(
            status_code=503,
            detail="Face detection models failed to load"
        )
    
    # Check if classification models exist
    if svm_model is None or label_encoder is None:
        raise HTTPException(
            status_code=503,
            detail="Face classification models not available"
        )
    
    image_bytes = await file.read()

    # Convert bytes to OpenCV image
    npimg = np.frombuffer(image_bytes, np.uint8)
    frame = cv2.imdecode(npimg, cv2.IMREAD_COLOR)

    if frame is None:
        return {"error": "Invalid image"}

    # Convert to PIL
    rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
    pil_img = Image.fromarray(rgb)

    # Detect faces with error handling
    try:
        boxes, probs = mtcnn.detect(pil_img)
    except Exception as e:
        logger.error(f"Error detecting faces: {e}")
        return {"error": f"Face detection failed: {str(e)}"}

    results = []

    if boxes is not None:
        for box, prob in zip(boxes, probs):
            if prob < 0.9:
                continue

            try:
                x1, y1, x2, y2 = [int(b) for b in box]
                face = mtcnn(pil_img.crop((x1, y1, x2, y2)))

                if face is None:
                    continue

                embedding = get_embedding(face)
                
                if embedding is None:
                    continue
                    
                pred_idx = svm_model.predict([embedding])[0]
                identity = label_encoder.inverse_transform([pred_idx])[0]
                confidence = float(np.max(svm_model.predict_proba([embedding])))

                results.append({
                    "identity": identity,
                    "confidence": round(confidence, 3),
                    "bbox": [x1, y1, x2, y2]
                })
            except Exception as e:
                logger.error(f"Error processing face: {e}")
                # Continue to next face

    return {
        "faces_detected": len(results),
        "results": results
    }

# -----------------------------
# Face Search Endpoint (NEW)
# -----------------------------

@router.post("/search")
async def search_face(
    file: UploadFile = File(...),
    event_id: Optional[str] = Form(None)
):
    """
    Search for a face in the database (Clusters OR Attendees)
    
    Args:
        file: Selfie image
        event_id: Optional event ID to scope the search
        
    Returns:
        Best match cluster_id OR attendee_id
    """
    logger.info(f"Face search requested. Event scope: {event_id}")
    
    # Lazy load models
    if not load_face_models():
        raise HTTPException(status_code=503, detail="Models not loaded")
        
    try:
        # 1. Process Image
        image_bytes = await file.read()
        npimg = np.frombuffer(image_bytes, np.uint8)
        frame = cv2.imdecode(npimg, cv2.IMREAD_COLOR)
        
        if frame is None:
            raise HTTPException(status_code=400, detail="Invalid image")
            
        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        pil_img = Image.fromarray(rgb)
        
        # 2. Detect & Generate Embedding
        boxes, probs = mtcnn.detect(pil_img)
        
        if boxes is None or len(boxes) == 0:
            raise HTTPException(status_code=400, detail="No face detected. Please try again.")
            
        # Use largest face
        box = boxes[0]
        face_tensor = mtcnn(pil_img)
        
        if face_tensor is None:
            raise HTTPException(status_code=500, detail="Face extraction failed")
         
        # Ensure tensor is on correct device for embedding generation
        global device
        if device is not None:
             face_tensor = face_tensor.to(device)

        # Get robust embedding
        search_embedding = generate_robust_embedding(face_tensor, pil_img)
        
        if search_embedding is None:
            raise HTTPException(status_code=500, detail="Embedding generation failed")
            
        # 3. Search against Database
        if not execute_query:
            raise HTTPException(status_code=503, detail="Database not available")
            
        BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        
        best_match = {
            "type": None, # 'cluster' or 'attendee'
            "id": None,
            "score": -1.0
        }
        
        # --- A. Search Clusters (faces table) ---
        query_faces = """
        SELECT f.person_cluster_id, f.embedding_path, f.confidence
        FROM faces f
        JOIN photos p ON f.photo_id = p.id
        WHERE f.person_cluster_id IS NOT NULL 
          AND f.embedding_path IS NOT NULL
        """
        params_faces = []
        if event_id and event_id != 'null':
            query_faces += " AND p.event_id = %s"
            params_faces.append(int(event_id))
            
        query_faces += " ORDER BY f.confidence DESC LIMIT 2000"
        
        faces_data = execute_query(query_faces, tuple(params_faces))
        
        if faces_data:
             cluster_scores = {}
             for face in faces_data:
                cluster_id = face['person_cluster_id']
                emb_path = face['embedding_path']
                full_path = os.path.join(BASE_DIR, emb_path)
                
                if not os.path.exists(full_path): continue
                    
                try:
                    db_embedding = np.load(full_path)
                    # Normalize DB embedding for Cosine Similarity
                    db_norm = np.linalg.norm(db_embedding)
                    if db_norm > 0:
                        db_embedding = db_embedding / db_norm
                    
                    # Cosine Similarity (Dot product of normalized vectors)
                    similarity = np.dot(search_embedding, db_embedding)
                    
                    if cluster_id not in cluster_scores: cluster_scores[cluster_id] = []
                    cluster_scores[cluster_id].append(similarity)
                    
                    if similarity > best_match["score"]:
                        best_match["score"] = similarity
                        best_match["id"] = cluster_id
                        best_match["type"] = 'cluster'
                except: continue

        # --- B. Search Attendees (attendees table) ---
        # Only if cluster match isn't perfect, or to find the attendee record
        query_attendees = """
        SELECT id, face_embedding_path
        FROM attendees
        WHERE face_embedding_path IS NOT NULL
        """
        params_attendees = []
        if event_id and event_id != 'null':
            query_attendees += " AND event_id = %s"
            params_attendees.append(int(event_id))
            
        attendees_data = execute_query(query_attendees, tuple(params_attendees))
        
        logger.info(f"Searching {len(attendees_data) if attendees_data else 0} attendees")
        
        if attendees_data:
            for attendee in attendees_data:
                att_id = attendee['id']
                emb_path = attendee['face_embedding_path']
                full_path = os.path.join(BASE_DIR, emb_path)
                
                if not os.path.exists(full_path): continue
                
                try:
                    db_embedding = np.load(full_path)
                    # Normalize DB embedding
                    db_norm = np.linalg.norm(db_embedding)
                    if db_norm > 0:
                        db_embedding = db_embedding / db_norm
                        
                    similarity = np.dot(search_embedding, db_embedding)
                    
                    # Log high scores for debug
                    if similarity > 0.4:
                        logger.info(f"Attendee {att_id} score: {similarity:.4f}")
                    
                    if similarity > best_match["score"]:
                        best_match["score"] = similarity
                        best_match["id"] = att_id
                        best_match["type"] = 'attendee'
                except Exception as e: 
                    logger.warning(f"Error checking attendee {att_id}: {e}")
                    continue

        logger.info(f"Best match: {best_match['type']} {best_match['id']} with score {best_match['score']:.4f}")

        # 4. Evaluate Results
        # Threshold: 0.60 for Cosine Similarity
        if best_match["score"] > 0.60:
            
            result = {
                "success": True,
                "confidence": float(best_match["score"]),
                "message": "Match found",
                "match_type": best_match["type"]
            }
            
            if best_match["type"] == 'cluster':
                result["cluster_id"] = best_match["id"]
                # TODO: Try to link cluster to attendee if possible
            else:
                result["attendee_id"] = best_match["id"]
                # For basic compatibility, if we found an attendee but no cluster (no photos yet),
                # we return attendee_id. Frontend should handle this.
                result["cluster_id"] = None 
                
            return result
        else:
            raise HTTPException(status_code=404, detail="No matching person found")
            
    except HTTPException as he:
        raise he
    except Exception as e:
        logger.error(f"Search error: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


# -----------------------------
# Photo Clustering Endpoints
# -----------------------------

@router.get("/training/metrics")
async def get_training_metrics(event_id: Optional[int] = None):
    """Get training metrics and status"""
    try:
        if has_database:
            # Get total photos
            total_photos_result = execute_query(
                "SELECT COUNT(*) as count FROM photos" + 
                (" WHERE event_id = %s" if event_id else ""),
                (event_id,) if event_id else ()
            )
            total_photos = total_photos_result[0]["count"] if total_photos_result else 0
            
            # Get processed photos (faces detected)
            processed_photos_result = execute_query(
                "SELECT COUNT(DISTINCT photo_id) as count FROM faces f JOIN photos p ON f.photo_id = p.id " +
                ("WHERE p.event_id = %s" if event_id else ""),
                (event_id,) if event_id else ()
            )
            processed_photos = processed_photos_result[0]["count"] if processed_photos_result else 0
            
            # Get total faces
            total_faces_result = execute_query(
                "SELECT COUNT(*) as count FROM faces f JOIN photos p ON f.photo_id = p.id " +
                ("WHERE p.event_id = %s" if event_id else ""),
                (event_id,) if event_id else ()
            )
            total_faces = total_faces_result[0]["count"] if total_faces_result else 0
            
            # Get unique identities (clusters)
            unique_identities_result = execute_query(
                "SELECT COUNT(DISTINCT person_cluster_id) as count FROM faces f JOIN photos p ON f.photo_id = p.id " +
                "WHERE f.person_cluster_id IS NOT NULL" +
                (" AND p.event_id = %s" if event_id else ""),
                (event_id,) if event_id else ()
            )
            unique_identities = unique_identities_result[0]["count"] if unique_identities_result else 0
            
            # Get latest training job status
            latest_training = execute_query(
                "SELECT * FROM training_jobs " +
                ("WHERE event_id = %s " if event_id else "") +
                "ORDER BY created_at DESC LIMIT 1",
                (event_id,) if event_id else ()
            )
            
            if latest_training and len(latest_training) > 0:
                job = latest_training[0]
                completion_status = f"{job['progress']}%"
                training_in_progress = job['status'] == 'in_progress'
                last_training_timestamp = job['completed_at'].isoformat() if job['completed_at'] else None
            else:
                completion_status = "0%"
                training_in_progress = False
                last_training_timestamp = None
            
            return TrainingMetrics(
                total_photos=total_photos,
                total_faces=total_faces,
                unique_identities=unique_identities,
                completion_status=completion_status,
                last_training_timestamp=last_training_timestamp,
                training_in_progress=training_in_progress
            )
            
    except Exception as e:
        logger.error(f"Error fetching metrics from database: {e}")
        # Fall through to fallback
    
    # Fallback: return in-memory metrics
    return TrainingMetrics(**training_metrics)

@router.post("/training/start")
async def start_training(
    background_tasks: BackgroundTasks,
    event_id: str = Form(...), 
    admin_id: str = Form(...)
):
    """
    Start the face detection and clustering training process
    
    Args:
        background_tasks: FastAPI background tasks handler
        event_id: Event ID to train on
        admin_id: Admin user ID initiating training
        
    Returns:
        Training start confirmation
    """
    logger.info(f"Training start requested for event: {event_id} by admin: {admin_id}")
    
    # Get total photos for the event
    total_photos = 0
    if execute_query:
        try:
            result = execute_query(
                "SELECT COUNT(*) as count FROM photos WHERE event_id = %s",
                (int(event_id),)
            )
            total_photos = result[0]["count"] if result else 0
        except Exception as e:
            logger.error(f"Error getting photo count: {e}")
    
    if total_photos == 0:
        raise HTTPException(
            status_code=400,
            detail="No photos found for this event. Please upload photos first."
        )
    
    # Create training job in database
    if execute_insert:
        try:
            training_job_id = execute_insert(
                """INSERT INTO training_jobs 
                (event_id, status, progress, total_photos, started_at) 
                VALUES (%s, %s, %s, %s, %s)""",
                (
                    int(event_id),
                    'in_progress',
                    0,
                    total_photos,
                    datetime.now()
                )
            )
            logger.info(f"Training job created with ID: {training_job_id}")
            
            # Update in-memory state
            training_metrics["training_in_progress"] = True
            training_metrics["last_training_timestamp"] = datetime.now().isoformat()
            
            # Start background processing
            background_tasks.add_task(process_training_job, training_job_id, int(event_id))
            logger.info(f"Background task queued for training job {training_job_id}")
            
            return {
                "status": "success",
                "success": True,
                "message": "Training process started",
                "event_id": event_id,
                "training_job_id": training_job_id,
                "total_photos": total_photos,
                "timestamp": training_metrics["last_training_timestamp"]
            }
        except Exception as e:
            logger.error(f"Error creating training job: {e}")
            raise HTTPException(status_code=500, detail=f"Failed to start training: {str(e)}")
    else:
        raise HTTPException(
            status_code=503,
            detail="Database not available"
        )

@router.get("/training/active")
async def get_active_trainings():
    """
    Get all active and queued training jobs from database
    
    Returns:
        List of active training jobs
    """
    logger.info("Active trainings requested")
    
    if execute_query:
        try:
            trainings = execute_query(
                """SELECT tj.*, e.name as event_name 
                FROM training_jobs tj
                JOIN events e ON tj.event_id = e.id
                WHERE tj.status IN ('in_progress', 'queued')
                ORDER BY tj.created_at DESC"""
            )
            
            active_trainings = []
            for training in trainings:
                active_trainings.append({
                    "id": f"training_{training['id']}",
                    "eventName": training['event_name'],
                    "status": training['status'],
                    "progress": training['progress'],
                    "startedAt": training['started_at'].isoformat() if training['started_at'] else None,
                    "photosProcessed": training['photos_processed'],
                    "totalPhotos": training['total_photos'],
                    "facesDetected": training['faces_detected']
                })
            
            return {
                "trainings": active_trainings,
                "count": len(active_trainings)
            }
        except Exception as e:
            logger.error(f"Error fetching active trainings: {e}")
        return {"trainings": [], "count": 0}

@router.get("/upload/active")
async def get_active_uploads():
    """
    Get all active upload jobs with progress information
    
    Returns:
        List of active upload jobs with progress details
    """
    logger.info("Active uploads requested")
    
    if execute_query:
        try:
            # Get active upload jobs with event names
            uploads = execute_query(
                """SELECT 
                    uj.id, uj.event_id, uj.photographer_id, uj.folder_name,
                    uj.status, uj.progress, uj.photos_processed, uj.total_photos,
                    uj.photos_uploaded, uj.photos_failed, uj.started_at,
                    e.name as event_name,
                    u.full_name as photographer_name
                FROM upload_jobs uj
                LEFT JOIN events e ON uj.event_id = e.id
                LEFT JOIN users u ON uj.photographer_id = u.id
                WHERE uj.status IN ('queued', 'in_progress')
                ORDER BY uj.created_at DESC"""
            )
            
            active_uploads = []
            for upload in uploads:
                active_uploads.append({
                    "id": f"upload_{upload['id']}",
                    "eventName": upload['event_name'] or f"Event {upload['event_id']}",
                    "photographerName": upload['photographer_name'] or f"User {upload['photographer_id']}",
                    "folderName": upload['folder_name'],
                    "status": upload['status'],
                    "progress": upload['progress'],
                    "startedAt": upload['started_at'].isoformat() if upload['started_at'] else None,
                    "photosProcessed": upload['photos_processed'],
                    "totalPhotos": upload['total_photos'],
                    "photosUploaded": upload['photos_uploaded'],
                    "photosFailed": upload['photos_failed']
                })
            
            return {
                "uploads": active_uploads,
                "count": len(active_uploads)
            }
        except Exception as e:
            logger.error(f"Error fetching active uploads: {e}")
            return {"uploads": [], "count": 0}
    else:
        return {"uploads": [], "count": 0}

@router.get("/clusters/{event_id}")
async def get_clusters(event_id: int):
    """
    Get all face clusters for an event
    
    Args:
        event_id: The event ID to get clusters for
        
    Returns:
        List of clusters with sample faces and statistics
    """
    logger.info(f"🔍 Clusters requested for event: {event_id}")
    
    if not execute_query:
        logger.warning("Database not available")
        return {"clusters": [], "event_id": event_id, "count": 0}
    
    try:
        # First, check total faces in database
        total_faces_check = execute_query(
            "SELECT COUNT(*) as count FROM faces f JOIN photos p ON f.photo_id = p.id WHERE p.event_id = %s",
            (event_id,)
        )
        logger.info(f"📊 Total faces in database for event {event_id}: {total_faces_check[0]['count']}")
        
        # Check how many have clusters assigned
        clustered_faces_check = execute_query(
            "SELECT COUNT(*) as count FROM faces f JOIN photos p ON f.photo_id = p.id WHERE p.event_id = %s AND f.person_cluster_id IS NOT NULL",
            (event_id,)
        )
        logger.info(f"📊 Faces with cluster assigned: {clustered_faces_check[0]['count']}")
        
        # Check total clusters
        cluster_count_check = execute_query(
            "SELECT COUNT(*) as count FROM people_clusters WHERE event_id = %s",
            (event_id,)
        )
        logger.info(f"📊 Total clusters in database: {cluster_count_check[0]['count']}")
        
        # Get all clusters for the event with face counts
        clusters_query = """
            SELECT 
                pc.id,
                pc.cluster_name,
                pc.created_at,
                pc.updated_at,
                COUNT(f.id) as total_faces
            FROM people_clusters pc
            LEFT JOIN faces f ON pc.id = f.person_cluster_id
            WHERE pc.event_id = %s
            GROUP BY pc.id, pc.cluster_name, pc.created_at, pc.updated_at
            HAVING total_faces > 0
            ORDER BY total_faces DESC
        """
        
        clusters = execute_query(clusters_query, (event_id,))
        logger.info(f"📊 Found {len(clusters)} clusters with faces")
        
        result_clusters = []
        for cluster in clusters:
            # Get ALL faces for this cluster (not limited)
            faces_query = """
                SELECT 
                    f.id,
                    f.x,
                    f.y,
                    f.width,
                    f.height,
                    f.confidence,
                    f.embedding_path,
                    p.file_path as photo_path
                FROM faces f
                JOIN photos p ON f.photo_id = p.id
                WHERE f.person_cluster_id = %s
                ORDER BY f.confidence DESC
            """
            
            all_faces = execute_query(faces_query, (cluster['id'],))
            
            # Format all faces to match frontend expectations
            formatted_faces = []
            for face in all_faces:
                formatted_faces.append({
                    'id': face['id'],
                    'bbox': [face['x'], face['y'], face['width'], face['height']],
                    'confidence': face['confidence'],
                    'embedding_path': face['embedding_path'],
                    'photo_url': face['photo_path']
                })
            
            result_clusters.append({
                'id': cluster['id'],
                'name': cluster['cluster_name'] or f"Person {cluster['id']}",
                'total_faces': cluster['total_faces'],
                'sample_faces': formatted_faces,  # Now contains ALL faces, not just 4
                'created_at': cluster['created_at'].isoformat() if cluster['created_at'] else None,
                'updated_at': cluster['updated_at'].isoformat() if cluster['updated_at'] else None
            })
        
        total_faces_in_result = sum(c['total_faces'] for c in result_clusters)
        logger.info(f"✅ Returning {len(result_clusters)} clusters with {total_faces_in_result} total faces")
        
        return {
            'clusters': result_clusters,
            'event_id': event_id,
            'count': len(result_clusters),
            'total_faces': total_faces_in_result
        }
        
    except Exception as e:
        logger.error(f"Error fetching clusters: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to fetch clusters: {str(e)}")

@router.get("/clusters/{cluster_id}/faces")
async def get_cluster_faces(cluster_id: int, limit: int = 100, offset: int = 0):
    """
    Get all faces for a specific cluster
    
    Args:
        cluster_id: The cluster ID to get faces for
        limit: Maximum number of faces to return (default 100)
        offset: Offset for pagination (default 0)
        
    Returns:
        List of all faces in the cluster
    """
    logger.info(f"Faces requested for cluster: {cluster_id}, limit: {limit}, offset: {offset}")
    
    if not execute_query:
        logger.warning("Database not available")
        return {"faces": [], "cluster_id": cluster_id, "count": 0, "total": 0}
    
    try:
        # Get total count
        count_query = """
            SELECT COUNT(*) as total
            FROM faces
            WHERE person_cluster_id = %s
        """
        count_result = execute_query(count_query, (cluster_id,))
        total_faces = count_result[0]['total'] if count_result else 0
        
        # Get faces with pagination
        faces_query = """
            SELECT 
                f.id,
                f.x,
                f.y,
                f.width,
                f.height,
                f.confidence,
                f.embedding_path,
                f.detected_at,
                p.id as photo_id,
                p.file_path as photo_path,
                p.original_filename
            FROM faces f
            JOIN photos p ON f.photo_id = p.id
            WHERE f.person_cluster_id = %s
            ORDER BY f.confidence DESC, f.detected_at DESC
            LIMIT %s OFFSET %s
        """
        
        faces = execute_query(faces_query, (cluster_id, limit, offset))
        
        formatted_faces = []
        for face in faces:
            formatted_faces.append({
                'id': face['id'],
                'bbox': [face['x'], face['y'], face['width'], face['height']],
                'confidence': face['confidence'],
                'embedding_path': face['embedding_path'],
                'detected_at': face['detected_at'].isoformat() if face['detected_at'] else None,
                'photo_id': face['photo_id'],
                'photo_url': face['photo_path'],
                'original_filename': face['original_filename']
            })
        
        return {
            'faces': formatted_faces,
            'cluster_id': cluster_id,
            'count': len(formatted_faces),
            'total': total_faces,
            'limit': limit,
            'offset': offset
        }
        
    except Exception as e:
        logger.error(f"Error fetching cluster faces: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to fetch cluster faces: {str(e)}")

@router.post("/clusters/{cluster_id}/name")
async def update_cluster_name(cluster_id: int, name: str = Form(...)):
    """
    Update the name of a cluster
    
    Args:
        cluster_id: The cluster ID to update
        name: The new name for the cluster
        
    Returns:
        Success status and updated cluster info
    """
    logger.info(f"Updating cluster {cluster_id} name to: {name}")
    
    if not execute_query:
        logger.warning("Database not available")
        raise HTTPException(status_code=503, detail="Database not available")
    
    try:
        # Update cluster name
        update_query = """
            UPDATE people_clusters
            SET cluster_name = %s
            WHERE id = %s
        """
        
        execute_query(update_query, (name, cluster_id), fetch=False)
        
        # Get updated cluster info
        cluster_query = """
            SELECT id, cluster_name, event_id, created_at, updated_at
            FROM people_clusters
            WHERE id = %s
        """
        
        cluster = execute_query(cluster_query, (cluster_id,))
        
        if not cluster:
            raise HTTPException(status_code=404, detail=f"Cluster {cluster_id} not found")
        
        cluster_data = cluster[0]
        
        return {
            'success': True,
            'cluster': {
                'id': cluster_data['id'],
                'name': cluster_data['cluster_name'],
                'event_id': cluster_data['event_id'],
                'created_at': cluster_data['created_at'].isoformat() if cluster_data['created_at'] else None,
                'updated_at': cluster_data['updated_at'].isoformat() if cluster_data['updated_at'] else None
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating cluster name: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to update cluster name: {str(e)}")

@router.get("/folders")
async def get_folders(event_id: Optional[str] = None):
    """
    Get list of photo folders grouped by upload batch
    
    Args:
        event_id: Optional event ID to filter folders (defaults to 1)
        
    Returns:
        List of folder information with photo counts and metadata
    """
    # Default to event_id 1 if not specified
    eid = int(event_id) if event_id else 1
    logger.info(f"Folders list requested for event: {eid}")
    
    if not execute_query:
        logger.warning("Database not available")
        return {"folders": [], "event_id": eid, "count": 0, "total_photos": 0}
    
    try:
        # Query to get folders with photo counts and metadata
        # Extract folder name from file_path (works with both / and \ separators)
        folders_query = """
            SELECT 
                SUBSTRING_INDEX(SUBSTRING_INDEX(REPLACE(file_path, '\\\\', '/'), '/', 3), '/', -1) as folder_name,
                COUNT(*) as photo_count,
                MIN(upload_date) as first_upload,
                MAX(upload_date) as last_upload,
                user_id as photographer_id,
                MIN(file_path) as sample_path
            FROM photos
            WHERE event_id = %s
            GROUP BY folder_name, user_id
            ORDER BY first_upload DESC
        """
        
        folders_data = execute_query(folders_query, (eid,))
        
        if not folders_data:
            return {"folders": [], "event_id": eid, "count": 0, "total_photos": 0}
        
        # Get photographer names
        photographer_ids = list(set([f['photographer_id'] for f in folders_data]))
        photographers = {}
        
        if photographer_ids:
            placeholders = ','.join(['%s'] * len(photographer_ids))
            users_query = f"SELECT id, full_name FROM users WHERE id IN ({placeholders})"
            users_data = execute_query(users_query, tuple(photographer_ids))
            photographers = {u['id']: u['full_name'] for u in users_data} if users_data else {}
        
        # Format folder data
        folders = []
        total_photos = 0
        
        for idx, folder in enumerate(folders_data):
            folder_id = f"folder_{idx + 1}"
            folder_name = folder['folder_name']
            photo_count = folder['photo_count']
            total_photos += photo_count
            
            folders.append({
                "id": folder_id,
                "name": folder_name,
                "event_id": eid,
                "photographer_id": folder['photographer_id'],
                "photographer_name": photographers.get(folder['photographer_id'], 'Unknown'),
                "photo_count": photo_count,
                "upload_date": folder['first_upload'].isoformat() if folder['first_upload'] else None,
                "last_upload": folder['last_upload'].isoformat() if folder['last_upload'] else None,
                "folder_path": f"uploads/event_{eid}/{folder_name}",
                "subfolders": [],  # For compatibility with existing UI
                "date": folder['first_upload'].strftime('%Y-%m-%d') if folder['first_upload'] else None,
                "totalPhotos": photo_count  # For existing UI compatibility
            })
        
        return {
            "folders": folders,
            "event_id": eid,
            "count": len(folders),
            "total_photos": total_photos
        }
        
    except Exception as e:
        logger.error(f"Error fetching folders: {e}", exc_info=True)
        return {"folders": [], "event_id": eid, "count": 0, "total_photos": 0}

@router.get("/folders/{folder_id}/photos")
async def get_folder_photos(folder_id: str, event_id: Optional[str] = None, folder_name: Optional[str] = None):
    """
    Get all photos within a specific folder
    
    Args:
        folder_id: Folder identifier (e.g., 'folder_1')
        event_id: Event ID (defaults to 1)
        folder_name: Actual folder name from file system (query param)
        
    Returns:
        List of photos in the folder with metadata
    """
    eid = int(event_id) if event_id else 1
    logger.info(f"Folder photos requested - folder_id: {folder_id}, event: {eid}, folder_name: {folder_name}")
    
    if not execute_query:
        logger.warning("Database not available")
        return {"folder_id": folder_id, "folder_name": folder_name or "Unknown", "photos": [], "count": 0}
    
    if not folder_name:
        return {"folder_id": folder_id, "folder_name": "Unknown", "photos": [], "count": 0, "error": "folder_name required"}
    
    try:
        # Query photos in the specified folder
        photos_query = """
            SELECT 
                id,
                file_path,
                original_filename,
                mime_type,
                file_size,
                upload_date,
                width,
                height
            FROM photos
            WHERE event_id = %s
              AND file_path LIKE %s
            ORDER BY upload_date DESC
        """
        
        # Build LIKE pattern to match folder (handle both / and \ separators)
        # First try with backslashes (Windows), then forward slashes (Unix)
        folder_pattern_backslash = f"uploads\\\\event_{eid}\\\\{folder_name}%"
        photos_data = execute_query(photos_query, (eid, folder_pattern_backslash))
        
        # If no results, try forward slashes
        if not photos_data:
            folder_pattern_forward = f"uploads/event_{eid}/{folder_name}%"
            photos_data = execute_query(photos_query, (eid, folder_pattern_forward))
        
        if not photos_data:
            return {
                "folder_id": folder_id,
                "folder_name": folder_name,
                "photos": [],
                "count": 0
            }
        
        # Format photo data
        photos = []
        for photo in photos_data:
            photos.append({
                "id": photo['id'],
                "filename": photo['original_filename'],
                "file_path": photo['file_path'],
                "url": f"/{photo['file_path']}",  # Relative URL for serving
                "mime_type": photo['mime_type'],
                "file_size": photo['file_size'],
                "upload_date": photo['upload_date'].isoformat() if photo['upload_date'] else None,
                "width": photo['width'],
                "height": photo['height']
            })
        
        return {
            "folder_id": folder_id,
            "folder_name": folder_name,
            "photos": photos,
            "count": len(photos)
        }
        
    except Exception as e:
        logger.error(f"Error fetching folder photos: {e}", exc_info=True)
        return {"folder_id": folder_id, "folder_name": folder_name or "Unknown", "photos": [], "count": 0, "error": str(e)}

@router.delete("/folders/{folder_name}")
async def delete_folder(folder_name: str, event_id: Optional[str] = None):
    """
    Delete a folder and all its photos
    
    Args:
        folder_name: Name of the folder to delete
        event_id: Event ID (defaults to 1)
        
    Returns:
        Success or failure message
    """
    # Default to event_id 1 if not specified
    eid = int(event_id) if event_id else 1
    logger.info(f"Deleting folder: {folder_name} from event: {eid}")
    
    if not execute_query or not execute_update:
        logger.warning("Database not available")
        raise HTTPException(
            status_code=503, 
            detail="Database connection not available"
        )
    
    try:
        # 1. Get all photos in this folder to find file paths
        photos_query = """
            SELECT id, file_path 
            FROM photos 
            WHERE event_id = %s 
            AND SUBSTRING_INDEX(SUBSTRING_INDEX(REPLACE(file_path, '\\\\', '/'), '/', 3), '/', -1) = %s
        """
        
        photos_data = execute_query(photos_query, (eid, folder_name))
        
        if not photos_data:
            raise HTTPException(
                status_code=404,
                detail=f"Folder not found: {folder_name}"
            )
        
        # 2. Get faces and their embedding paths for these photos
        photo_ids = [p['id'] for p in photos_data]
        placeholders = ','.join(['%s'] * len(photo_ids))
        
        faces_query = f"""
            SELECT id, embedding_path
            FROM faces 
            WHERE photo_id IN ({placeholders})
        """
        
        faces_data = execute_query(faces_query, tuple(photo_ids))
        face_ids = [f['id'] for f in faces_data] if faces_data else []
        embedding_paths = [f['embedding_path'] for f in faces_data if f.get('embedding_path')] if faces_data else []
        
        # Start database transaction
        execute_update("START TRANSACTION")
        
        # 3. Delete faces (cascade will handle related records)
        photo_placeholders = ','.join(['%s'] * len(photo_ids))
        if photo_ids:
            execute_update(
                f"DELETE FROM faces WHERE photo_id IN ({photo_placeholders})",
                tuple(photo_ids)
            )
        
        # 4. Delete photos from database
        if photo_ids:
            execute_update(
                f"DELETE FROM photos WHERE id IN ({photo_placeholders})",
                tuple(photo_ids)
            )
        
        # Commit the transaction
        execute_update("COMMIT")
        
        # 5. Delete embedding files from disk
        deleted_embeddings = 0
        for embedding_path in embedding_paths:
            if embedding_path:
                full_path = os.path.join(BASE_DIR, embedding_path)
                if os.path.exists(full_path):
                    try:
                        os.remove(full_path)
                        deleted_embeddings += 1
                    except Exception as e:
                        logger.warning(f"Failed to delete embedding file {full_path}: {e}")
        
        if deleted_embeddings > 0:
            logger.info(f"Deleted {deleted_embeddings} embedding files from disk")
        
        # 6. Delete photo folder from disk
        event_folder = f"event_{eid}"
        folder_path = os.path.join(BASE_DIR, "uploads", event_folder, folder_name)
        
        if os.path.exists(folder_path) and os.path.isdir(folder_path):
            try:
                shutil.rmtree(folder_path)
                logger.info(f"Deleted folder from disk: {folder_path}")
            except Exception as e:
                logger.error(f"Failed to delete folder from disk: {e}")
                # Continue even if file deletion fails - data is already removed from DB
        
        return {
            "success": True,
            "message": f"Folder '{folder_name}' deleted successfully",
            "deleted_photos": len(photo_ids),
            "deleted_faces": len(face_ids),
            "deleted_embeddings": deleted_embeddings
        }
        
    except HTTPException:
        # Rollback transaction on known errors
        if execute_update:
            try:
                execute_update("ROLLBACK")
            except:
                pass
        raise
    except Exception as e:
        # Rollback transaction on unexpected errors
        if execute_update:
            try:
                execute_update("ROLLBACK")
            except:
                pass
        logger.error(f"Error deleting folder: {e}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Failed to delete folder: {str(e)}"
        )

@router.get("/attendee/photos/{attendee_id}")
async def get_attendee_photos(attendee_id: str, event_id: str):
    """
    Get all photos that match a specific attendee's face
    
    Args:
        attendee_id: Unique identifier for the attendee
        event_id: Event ID to search photos in
        
    Returns:
        List of matched photos for the attendee
    """
    logger.info(f"Attendee photos requested - attendee: {attendee_id}, event: {event_id}")
    
    # Convert string IDs to integers
    try:
        attendee_id_int = int(attendee_id)
        event_id_int = int(event_id)
    except ValueError:
        raise HTTPException(
            status_code=400,
            detail="Invalid attendee ID or event ID"
        )
    
    if not load_face_models():
        raise HTTPException(
            status_code=503,
            detail="Face recognition models not available"
        )
        
    # Load attendee profile data
    attendee_data = None
    attendee_name = "Unknown Attendee"
    event_name = "Unknown Event"
    matched_photos = []
    event_data = None
    
    try:
        # Get attendee profile data
        if execute_query_safely:
            attendee_data = execute_query_safely(
                "SELECT id, full_name, profile_photo_id FROM users WHERE id = %s",
                (attendee_id_int,)
            )
        elif execute_query:
            attendee_data = execute_query(
                "SELECT id, full_name, profile_photo_id FROM users WHERE id = %s",
                (attendee_id_int,)
            )
            
        if attendee_data and len(attendee_data) > 0:
            attendee_name = attendee_data[0]['full_name']
            
            # Get event name
            if execute_query_safely:
                event_data = execute_query_safely(
                    "SELECT name FROM events WHERE id = %s",
                    (event_id_int,)
                )
            elif execute_query:
                event_data = execute_query(
                    "SELECT name FROM events WHERE id = %s",
                    (event_id_int,)
                )
                
            if event_data and len(event_data) > 0:
                event_name = event_data[0]['name']
                
            if event_data and len(event_data) > 0:
                event_name = event_data[0]['name']
            
            # Get profile photo
            profile_photo_id = attendee_data[0].get('profile_photo_id')
            profile_photo = None
            profile_embedding = None
            photo_data = None
            
            if profile_photo_id:
                # Get profile photo path
                if execute_query_safely:
                    photo_data = execute_query_safely(
                        "SELECT file_path FROM photos WHERE id = %s",
                        (profile_photo_id,)
                    )
                elif execute_query:
                    photo_data = execute_query(
                        "SELECT file_path FROM photos WHERE id = %s",
                        (profile_photo_id,)
                    )
                    
                if photo_data and len(photo_data) > 0:
                    profile_photo = os.path.join(BASE_DIR, photo_data[0]['file_path'])
            
            # If no profile photo ID, look for an existing face embedding for this user
            embedding_data = None
            if not profile_photo:
                if execute_query_safely:
                    embedding_data = execute_query_safely(
                        """
                        SELECT f.embedding_path
                        FROM faces f
                        JOIN photos p ON f.photo_id = p.id
                        JOIN people_clusters pc ON f.person_cluster_id = pc.id
                        WHERE pc.cluster_name = %s AND p.event_id = %s
                        LIMIT 1
                        """,
                        (attendee_name, event_id_int)
                    )
                elif execute_query:
                    embedding_data = execute_query(
                        """
                        SELECT f.embedding_path
                        FROM faces f
                        JOIN photos p ON f.photo_id = p.id
                        JOIN people_clusters pc ON f.person_cluster_id = pc.id
                        WHERE pc.cluster_name = %s AND p.event_id = %s
                        LIMIT 1
                        """,
                        (attendee_name, event_id_int)
                    )
                    
                if embedding_data and len(embedding_data) > 0:
                    embedding_path = os.path.join(BASE_DIR, embedding_data[0]['embedding_path'])
                    if os.path.exists(embedding_path):
                        profile_embedding = np.load(embedding_path)
            
            # If we have a profile photo but no embedding, generate one
            if profile_photo and not profile_embedding and os.path.exists(profile_photo):
                # Load the image
                try:
                    img = Image.open(profile_photo)
                    
                    # Detect faces with proper error handling
                    if mtcnn is not None:
                        try:
                            boxes, probs = mtcnn.detect(img)
                            
                            if boxes is not None and probs is not None:
                                # Use the highest probability face
                                best_idx = np.argmax(probs)
                                if probs[best_idx] >= 0.9:  # Confidence threshold
                                    box = boxes[best_idx]
                                    x1, y1, x2, y2 = [int(b) for b in box]
                                    
                                    # Crop and align face
                                    face_img = img.crop((x1, y1, x2, y2))
                                    
                                    try:
                                        face_tensor = mtcnn(face_img)
                                        
                                        if face_tensor is not None:
                                            # Generate embedding
                                            profile_embedding = get_embedding(face_tensor)
                                    except Exception as e:
                                        logger.error(f"Error aligning face: {e}")
                        except Exception as e:
                            logger.error(f"Error detecting faces: {e}")
                except Exception as e:
                    logger.error(f"Error opening profile photo: {e}")
            
            # If we have a profile embedding, match against face clusters
            matched_photos = []
            faces_data = None
            
            if profile_embedding is not None:
                # Get all face embeddings for this event
                all_faces = []
                if execute_query_safely:
                    faces_data = execute_query_safely(
                        """
                        SELECT f.id, f.embedding_path, f.x, f.y, f.width, f.height, 
                               f.confidence, p.id as photo_id, p.file_path, p.original_filename
                        FROM faces f
                        JOIN photos p ON f.photo_id = p.id
                        WHERE p.event_id = %s
                        """,
                        (event_id_int,)
                    )
                elif execute_query:
                    faces_data = execute_query(
                        """
                        SELECT f.id, f.embedding_path, f.x, f.y, f.width, f.height, 
                               f.confidence, p.id as photo_id, p.file_path, p.original_filename
                        FROM faces f
                        JOIN photos p ON f.photo_id = p.id
                        WHERE p.event_id = %s
                        """,
                        (event_id_int,)
                    )
                    
                if faces_data:
                    for face in faces_data:
                        embedding_path = os.path.join(BASE_DIR, face['embedding_path'])
                        if os.path.exists(embedding_path):
                            try:
                                embedding = np.load(embedding_path)
                                
                                # Use Cosine Similarity (dot product of normalized vectors)
                                # Standard approach for FaceNet embeddings
                                profile_norm = np.linalg.norm(profile_embedding)
                                emb_norm = np.linalg.norm(embedding)
                                
                                if profile_norm > 0 and emb_norm > 0:
                                    similarity = np.dot(profile_embedding, embedding) / (profile_norm * emb_norm)
                                else:
                                    similarity = 0.0
                                
                                # If similarity is high enough, add to matched photos
                                # Threshold 0.55 is standard for FaceNet-PyTorch
                                if similarity >= 0.55:  # Threshold for matching
                                    matched_photos.append({
                                        "id": str(face['photo_id']),
                                        "url": f"/{face['file_path']}",
                                        "title": face['original_filename'],
                                        "tags": ["face", f"confidence:{face['confidence']}"],
                                        "face_box": {
                                            "x": face['x'],
                                            "y": face['y'],
                                            "width": face['width'],
                                            "height": face['height']
                                        },
                                        "similarity_score": float(similarity)
                                    })
                            except Exception as e:
                                logger.error(f"Error comparing embeddings: {e}")
                
                # Sort by similarity score (highest first)
                matched_photos.sort(key=lambda x: x['similarity_score'], reverse=True)
        
        # Return the results
        return {
            "attendee_id": attendee_id,
            "attendee_name": attendee_name,
            "event_id": event_id,
            "event_name": event_name,
            "matched_photos": matched_photos,
            "total_matches": len(matched_photos)
        }
                
    except Exception as e:
        logger.error(f"Error matching attendee photos: {e}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Failed to match attendee photos: {str(e)}"
        )

@router.post("/attendee/photos/download")
async def download_attendee_photos(attendee_id: str = Form(...), event_id: str = Form(...)):
    """
    Generate a ZIP file of all photos for an attendee
    
    Args:
        attendee_id: Unique identifier for the attendee
        event_id: Event ID to search photos in
        
    Returns:
        ZIP file download link
    """
    logger.info(f"Photo download requested - attendee: {attendee_id}, event: {event_id}")
    
    import zipfile
    import tempfile
    import shutil
    from fastapi.responses import FileResponse
    import time
    
    # Get the matched photos first
    try:
        # Use the attendee photos endpoint to get the matched photos
        matched_photos = await get_attendee_photos(attendee_id, event_id)
        photo_list = matched_photos.get("matched_photos", [])
        attendee_name = matched_photos.get("attendee_name", "Unknown")
        
        if not photo_list:
            return {
                "success": False,
                "download_url": None,
                "total_photos": 0,
                "message": "No matching photos found for this attendee"
            }
        
        # Create a temporary directory for the ZIP file
        temp_dir = os.path.join(tempfile.gettempdir(), f"attendee_{attendee_id}_photos")
        os.makedirs(temp_dir, exist_ok=True)
        
        # Create a safe filename for the ZIP file
        safe_name = "".join([c if c.isalnum() else "_" for c in attendee_name])
        timestamp = int(time.time())
        zip_filename = f"{safe_name}_{timestamp}.zip"
        zip_path = os.path.join(temp_dir, zip_filename)
        
        # Create a ZIP file with the matched photos
        with zipfile.ZipFile(zip_path, 'w') as zip_file:
            for idx, photo in enumerate(photo_list):
                photo_url = photo["url"].strip("/")  # Remove leading slash
                photo_path = os.path.join(BASE_DIR, photo_url)
                
                if os.path.exists(photo_path):
                    # Get original filename or create a numbered one
                    original_name = photo.get("title", f"photo_{idx+1}.jpg")
                    
                    # Add to ZIP file
                    zip_file.write(photo_path, original_name)
                    logger.info(f"Added photo {photo_path} to ZIP file as {original_name}")
        
        # Create a permanent storage location for downloads
        downloads_dir = os.path.join(BASE_DIR, "downloads")
        os.makedirs(downloads_dir, exist_ok=True)
        
        # Copy the ZIP file to downloads directory
        final_zip_path = os.path.join(downloads_dir, zip_filename)
        shutil.copy2(zip_path, final_zip_path)
        
        # Clean up temporary directory
        try:
            os.remove(zip_path)
            os.rmdir(temp_dir)
        except:
            logger.warning(f"Could not clean up temporary directory {temp_dir}")
        
        # Return the download URL
        download_url = f"/downloads/{zip_filename}"
        
        return {
            "success": True,
            "download_url": download_url,
            "total_photos": len(photo_list),
            "message": f"ZIP file created with {len(photo_list)} photos"
        }
    
    except Exception as e:
        logger.error(f"Error creating ZIP file: {e}", exc_info=True)
        return {
            "success": False,
            "download_url": None,
            "total_photos": 0,
            "message": f"Error creating ZIP file: {str(e)}"
        }

@router.post("/folders/upload")
async def upload_folder(
    files: List[UploadFile] = File(...),
    folder_name: str = Form(...),
    event_id: str = Form(...),
    photographer_id: str = Form(...)
):
    """
    Upload a folder of photos (batch upload) with live progress tracking
    
    Args:
        files: List of photo files
        folder_name: Name of the folder being uploaded
        event_id: Event ID associated with photos
        photographer_id: ID of photographer uploading
        
    Returns:
        Upload job ID for progress tracking
    """
    logger.info(f"Folder upload requested - {len(files)} files, folder: {folder_name}")
    
    # Create upload job for progress tracking
    upload_job_id = None
    if execute_insert:
        try:
            upload_job_id = execute_insert(
                """INSERT INTO upload_jobs 
                (event_id, photographer_id, folder_name, status, total_photos, started_at) 
                VALUES (%s, %s, %s, %s, %s, %s)""",
                (
                    int(event_id),
                    int(photographer_id), 
                    folder_name,
                    'in_progress',
                    len(files),
                    datetime.now()
                )
            )
            logger.info(f"Upload job created with ID: {upload_job_id}")
        except Exception as e:
            logger.error(f"Failed to create upload job: {e}")
    
    # Setup upload directory
    BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    UPLOAD_DIR = os.path.join(BASE_DIR, "uploads")
    
    uploaded_files = []
    failed_files = []
    photos_processed = 0

    try:
        # Create event-specific directory
        event_upload_path = os.path.join(UPLOAD_DIR, f"event_{event_id}", folder_name)
        os.makedirs(event_upload_path, exist_ok=True)
    except Exception as e:
        logger.error(f"Failed to create upload directory: {e}")
        if upload_job_id and execute_update:
            execute_update(
                "UPDATE upload_jobs SET status = %s, error_message = %s, completed_at = %s WHERE id = %s",
                ('failed', f"Directory creation failed: {str(e)}", datetime.now(), upload_job_id)
            )
        raise HTTPException(status_code=500, detail=f"Failed to create upload directory: {str(e)}")

    try:
        for file in files:
            try:
                # Validate file type
                original_filename = file.filename or "unnamed_file"
                file_ext = os.path.splitext(original_filename)[1].lower()
                
                allowed_extensions = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp']
                if file_ext not in allowed_extensions:
                    failed_files.append({
                        "filename": original_filename,
                        "error": f"File extension {file_ext} not allowed"
                    })
                    continue
                
                # Generate unique filename
                unique_filename = f"{uuid.uuid4()}{file_ext}"
                file_path = os.path.join(event_upload_path, unique_filename)
                relative_path = os.path.relpath(file_path, BASE_DIR)
                
                # Save the file
                with open(file_path, "wb") as buffer:
                    shutil.copyfileobj(file.file, buffer)
                
                file_size = os.path.getsize(file_path)
                
                # Store in database if available
                if execute_insert:
                    try:
                        photo_id = execute_insert(
                            """INSERT INTO photos 
                            (event_id, user_id, file_path, original_filename, mime_type, file_size, upload_date) 
                            VALUES (%s, %s, %s, %s, %s, %s, %s)""",
                            (
                                int(event_id),
                                int(photographer_id),
                                relative_path,
                                original_filename,
                                file.content_type or 'image/jpeg',
                                file_size,
                                datetime.now()
                            )
                        )
                        logger.info(f"Photo stored in database with ID: {photo_id}")
                    except Exception as db_error:
                        logger.error(f"Database error for {original_filename}: {db_error}")
                        # DEBUG: Raise error to frontend
                        raise HTTPException(status_code=500, detail=f"Database Insert Error: {str(db_error)}")
                        # File saved but not in DB - still count as uploaded
                
                uploaded_files.append({
                    "filename": original_filename,
                    "stored_filename": unique_filename,
                    "path": relative_path,
                    "size": file_size
                })
                
            except Exception as e:
                logger.error(f"Error uploading file {file.filename}: {str(e)}", exc_info=True)
                failed_files.append({
                    "filename": file.filename,
                    "error": str(e)
                })
            finally:
                await file.close()
                
            # Update progress every file (for live tracking)
            photos_processed += 1
            if upload_job_id and execute_update:
                try:
                    progress = int((photos_processed / len(files)) * 100)
                    execute_update(
                        """UPDATE upload_jobs 
                        SET photos_processed = %s, photos_uploaded = %s, photos_failed = %s, progress = %s
                        WHERE id = %s""",
                        (photos_processed, len(uploaded_files), len(failed_files), progress, upload_job_id)
                    )
                    logger.info(f"Upload progress: {photos_processed}/{len(files)} photos, {len(uploaded_files)} uploaded, {len(failed_files)} failed")
                except Exception as e:
                    logger.error(f"Failed to update upload progress: {e}")
            
            # Add a small delay to make progress visible (500ms per file)
            await asyncio.sleep(0.5)
        
        # Complete the upload job
        if upload_job_id and execute_update:
            try:
                final_status = 'completed' if len(failed_files) == 0 else 'completed'  # Still completed even with some failures
                execute_update(
                    """UPDATE upload_jobs 
                    SET status = %s, completed_at = %s 
                    WHERE id = %s""",
                    (final_status, datetime.now(), upload_job_id)
                )
            except Exception as e:
                logger.error(f"Failed to complete upload job: {e}")
    except Exception as e:
        logger.error(f"Critical error during upload: {e}", exc_info=True)
        if upload_job_id and execute_update:
            try:
                execute_update(
                    "UPDATE upload_jobs SET status = %s, error_message = %s, completed_at = %s WHERE id = %s",
                    ('failed', str(e), datetime.now(), upload_job_id)
                )
            except:
                pass
        raise HTTPException(status_code=500, detail=str(e))
    
    # Update training metrics if database available
    if execute_query:
        try:
            # Update total photos count
            total_photos = execute_query(
                "SELECT COUNT(*) as count FROM photos WHERE event_id = %s",
                (int(event_id),)
            )
            if total_photos and len(total_photos) > 0:
                training_metrics["total_photos"] = total_photos[0]["count"]
        except Exception as e:
            logger.error(f"Error updating metrics: {e}")
    
    return {
        "success": len(failed_files) == 0,
        "upload_job_id": upload_job_id,
        "folder_name": folder_name,
        "event_id": event_id,
        "total_files": len(files),
        "uploaded": len(uploaded_files),
        "failed": len(failed_files),
        "files": uploaded_files,
        "errors": failed_files
    }

@router.delete("/folders/{folder_id}")
async def delete_folder(folder_id: str, event_id: Optional[int] = None):
    """
    Delete a folder and all its photos
    
    Args:
        folder_id: Folder identifier (e.g., 'folder_1')
        event_id: Event ID (defaults to 1)
        
    Returns:
        Deletion confirmation
    """
    eid = event_id if event_id else 1
    logger.info(f"Folder deletion requested - folder_id: {folder_id}, event: {eid}")
    
    if not execute_query:
        logger.warning("Database not available")
        raise HTTPException(status_code=503, detail="Database not available")
    
    # Extract folder number from ID (e.g., 'folder_1' -> '1')
    try:
        folder_index = int(folder_id.split('_')[1]) - 1
        logger.info(f"Extracted folder index {folder_index} from folder_id '{folder_id}'")
    except (IndexError, ValueError) as e:
        logger.error(f"Failed to extract folder index from '{folder_id}': {e}")
        raise HTTPException(status_code=400, detail=f"Invalid folder_id format: {folder_id}")
    
    try:
        # Get all folders for this event
        folders_query = """
            SELECT 
                SUBSTRING_INDEX(SUBSTRING_INDEX(REPLACE(file_path, '\\\\', '/'), '/', 3), '/', -1) as folder_name,
                COUNT(*) as photo_count,
                MIN(upload_date) as first_upload,
                MAX(upload_date) as last_upload,
                user_id as photographer_id,
                MIN(file_path) as sample_path
            FROM photos
            WHERE event_id = %s
            GROUP BY folder_name, user_id
            ORDER BY first_upload DESC
        """
        
        logger.info(f"Fetching folders for event {eid}")
        folders_data = execute_query(folders_query, (eid,))
        
        if not folders_data:
            logger.warning(f"No folders found for event {eid}")
            raise HTTPException(status_code=404, detail=f"No folders found for event {eid}")
        
        logger.info(f"Found {len(folders_data)} folders for event {eid}")
        
        # Make sure folder index is valid
        if folder_index < 0 or folder_index >= len(folders_data):
            logger.error(f"Folder index {folder_index} out of range (0-{len(folders_data)-1})")
            
            # List available folders for debugging
            available_folders = [f"folder_{i+1}" for i in range(len(folders_data))]
            logger.info(f"Available folder IDs: {available_folders}")
            
            raise HTTPException(
                status_code=404, 
                detail=f"Folder {folder_id} not found. Available folders: {available_folders}"
            )
        
        
        # Get the folder to delete
        folder = folders_data[folder_index]
        folder_name = folder['folder_name']
        
        logger.info(f"Found folder to delete: {folder_name} with {folder['photo_count']} photos")
        
        # Get all photos in this folder
        photos_query = """
            SELECT id, file_path
            FROM photos
            WHERE event_id = %s
              AND (file_path LIKE %s OR file_path LIKE %s)
        """
        
        # Search patterns for both slash types
        folder_pattern_backslash = f"uploads\\\\event_{eid}\\\\{folder_name}%"
        folder_pattern_forward = f"uploads/event_{eid}/{folder_name}%"
        
        logger.info(f"Searching for photos with patterns: '{folder_pattern_backslash}' or '{folder_pattern_forward}'")
        photos_data = execute_query(photos_query, (eid, folder_pattern_backslash, folder_pattern_forward))
        
        if not photos_data:
            logger.warning(f"No photos found in folder {folder_name}")
            return {
                "success": True,
                "message": f"Folder '{folder_name}' was empty, nothing to delete",
                "folder_name": folder_name,
                "deleted_photos": 0
            }
        
        logger.info(f"Found {len(photos_data)} photos to delete")
        
        # Get all photo IDs for batch deletion
        photo_ids = [photo['id'] for photo in photos_data]
        photo_paths = [photo['file_path'] for photo in photos_data]
        
        # Get all face IDs related to these photos
        if photo_ids:
            face_query = "SELECT id FROM faces WHERE photo_id IN ({})".format(
                ",".join(["%s"] * len(photo_ids))
            )
            
            face_data = execute_query(face_query, tuple(photo_ids))
            face_ids = [face['id'] for face in face_data] if face_data else []
            logger.info(f"Found {len(face_ids)} face records to delete")
        else:
            face_ids = []
        
        BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        deleted_files = []
        failed_files = []
        
        # Start a database transaction for deletion
        # Delete all related faces first
        if face_ids:
            try:
                faces_placeholders = ",".join(["%s"] * len(face_ids))
                execute_update(f"DELETE FROM faces WHERE id IN ({faces_placeholders})", tuple(face_ids))
                logger.info(f"Deleted {len(face_ids)} face records")
            except Exception as e:
                logger.error(f"Error deleting face records: {e}")
                raise HTTPException(status_code=500, detail=f"Error deleting face records: {str(e)}")
        
        # Then delete all photos
        if photo_ids:
            try:
                photos_placeholders = ",".join(["%s"] * len(photo_ids))
                execute_update(f"DELETE FROM photos WHERE id IN ({photos_placeholders})", tuple(photo_ids))
                logger.info(f"Deleted {len(photo_ids)} photo records from database")
            except Exception as e:
                logger.error(f"Error deleting photo records: {e}")
                raise HTTPException(status_code=500, detail=f"Error deleting photo records: {str(e)}")
        
        # Delete actual files
        for path in photo_paths:
            try:
                file_path = os.path.join(BASE_DIR, path)
                if os.path.exists(file_path):
                    os.remove(file_path)
                    deleted_files.append(path)
                else:
                    logger.warning(f"File not found: {file_path}")
                    failed_files.append(path)
            except Exception as e:
                logger.error(f"Error deleting file {path}: {e}")
                failed_files.append(path)
        
        # Try to delete the folder if empty
        try:
            folder_path_backslash = os.path.join(BASE_DIR, "uploads", f"event_{eid}", folder_name)
            folder_path_forward = os.path.join(BASE_DIR, "uploads/event_" + str(eid), folder_name)
            
            if os.path.exists(folder_path_backslash) and not os.listdir(folder_path_backslash):
                os.rmdir(folder_path_backslash)
                logger.info(f"Deleted empty folder: {folder_path_backslash}")
            
            if os.path.exists(folder_path_forward) and not os.listdir(folder_path_forward):
                os.rmdir(folder_path_forward)
                logger.info(f"Deleted empty folder: {folder_path_forward}")
        except Exception as e:
            logger.error(f"Error deleting folder: {e}")
        
        return {
            "success": True,
            "folder_name": folder_name,
            "folder_id": folder_id,
            "event_id": eid,
            "deleted_photos": len(deleted_files),
            "deleted_faces": len(face_ids),
            "failed_files": len(failed_files)
        }
        
    except HTTPException:
        # Re-raise HTTP exceptions without wrapping
        raise
    except Exception as e:
        logger.error(f"Error deleting folder: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Error deleting folder: {str(e)}")

@router.get("/events")
async def get_events():
    """
    Get list of all events
    
    Returns:
        List of events with photo counts
    """
    logger.info("Events list requested")
    
    if not execute_query:
        logger.warning("Database not available")
        return {
            "events": [],
            "count": 0
        }
    
    try:
        # Fetch all events with creator information and photo counts
        events_query = """
            SELECT 
                e.id,
                e.event_id,
                e.name,
                e.description,
                e.date,
                e.location,
                e.created_by,
                e.created_at,
                e.updated_at,
                u.full_name as creator_name,
                u.username as creator_username,
                COUNT(DISTINCT p.id) as total_photos,
                COUNT(DISTINCT f.id) as total_faces,
                COUNT(DISTINCT pc.id) as unique_identities
            FROM events e
            LEFT JOIN users u ON e.created_by = u.id
            LEFT JOIN photos p ON e.id = p.event_id
            LEFT JOIN faces f ON p.id = f.photo_id
            LEFT JOIN people_clusters pc ON e.id = pc.event_id
            GROUP BY e.id, e.event_id, e.name, e.description, e.date, e.location, 
                     e.created_by, e.created_at, e.updated_at,
                     u.full_name, u.username
            ORDER BY e.created_at DESC
        """
        
        if execute_query_safely:
            events_data = execute_query_safely(events_query, ())
        else:
            events_data = execute_query(events_query, ())
        
        if not events_data:
            return {
                "events": [],
                "count": 0
            }
        
        # Format events data
        events_list = []
        for event in events_data:
            photo_count = event['total_photos'] or 0
            events_list.append({
                "id": event['id'],
                "event_id": event['event_id'],
                "name": event['name'],
                "description": event['description'],
                "date": event['date'].isoformat() if event['date'] else None,
                "location": event['location'],
                "created_by": event['created_by'],
                "creator_name": event['creator_name'],
                "creator_username": event['creator_username'],
                "created_at": event['created_at'].isoformat() if event['created_at'] else None,
                "updated_at": event['updated_at'].isoformat() if event['updated_at'] else None,
                "total_photos": photo_count,
                "photo_count": photo_count,  # Alias for frontend compatibility
                "total_faces": event['total_faces'] or 0,
                "unique_identities": event['unique_identities'] or 0
            })
        
        return {
            "events": events_list,
            "count": len(events_list)
        }
    
    except Exception as e:
        logger.error(f"Error fetching events: {e}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Failed to retrieve events: {str(e)}"
        )

@router.post("/events/create")
async def create_event(
    background_tasks: BackgroundTasks,
    name: str = Form(...),
    date: str = Form(...),
    location: str = Form(...),
    description: Optional[str] = Form(None),
    admin_id: str = Form(...),
    time: Optional[str] = Form(None),
    photography_service: bool = Form(True),
    data_retention: str = Form('3'),
    photographer_ids: Optional[str] = Form(None), # JSON string of IDs
    registration_url_base: Optional[str] = Form(None),
    event_type: str = Form('corporate')
):
    """
    Create a new event with full configuration and generate its permanent QR code
    """
    logger.info(f"Full event creation requested: {name} by admin {admin_id}")
    
    try:
        import qrcode
        
        # 1. Validate Admin ID
        try:
            admin_id_int = int(admin_id)
        except ValueError:
            raise HTTPException(status_code=400, detail=f"Invalid admin_id: {admin_id}")

        # 2. Process Photographer IDs
        p_ids_int = []
        logger.info(f"Raw photographer_ids received: {photographer_ids}")
        if photographer_ids and photographer_ids.strip():
            try:
                # Handle both JSON array string and comma-separated string
                import json
                try:
                    p_ids_raw = json.loads(photographer_ids)
                    if isinstance(p_ids_raw, list):
                        p_ids_int = [int(pid) for pid in p_ids_raw if pid]
                    else:
                        p_ids_int = [int(p_ids_raw)]
                except json.JSONDecodeError:
                    # Fallback to comma-separated
                    p_ids_int = [int(pid.strip()) for pid in photographer_ids.split(',') if pid.strip()]
            except ValueError as ve:
                logger.warning(f"Invalid photographer_ids format: {photographer_ids}, error: {ve}")
        
        logger.info(f"Parsed photographer IDs: {p_ids_int}")
        # Primary photographer (first one) for backward compatibility
        primary_photographer_id = p_ids_int[0] if p_ids_int else None
        logger.info(f"Primary photographer ID: {primary_photographer_id}")

        # Select banner
        banner_path = None
        try:
            # Map event_type to folder name
            type_map = {
                'corporate': 'corporate',
                'wedding': 'wedding',
                'birthday': 'birthday'
            }
            # Normalize input - if type contains these words, use them
            et_lower = event_type.lower()
            folder_name = 'corporate'
            for key in type_map:
                if key in et_lower:
                    folder_name = type_map[key]
                    break
            
            banners_root = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "banners")
            target_dir = os.path.join(banners_root, folder_name)
            
            if os.path.exists(target_dir):
                files = [f for f in os.listdir(target_dir) if f.lower().endswith(('.png', '.jpg', '.jpeg'))]
                if files:
                    selected_file = random.choice(files)
                    # Relative path for frontend: /banners/corporate/image.jpg
                    banner_path = f"/banners/{folder_name}/{selected_file}"
                    logger.info(f"Selected banner: {banner_path}")
            else:
                 logger.warning(f"Banner folder not found: {target_dir}")
        except Exception as e:
            logger.error(f"Error selecting banner: {e}")

        # 3. Insert into Database
        # Map event_type to prefix
        type_prefix_map = {
            'birthday': 'brd',
            'corporate': 'crp',
            'wedding': 'wdg'
        }
        
        # Determine prefix based on event_type
        et_lower = event_type.lower()
        prefix = 'oth'
        for key, pfx in type_prefix_map.items():
            if key in et_lower:
                prefix = pfx
                break
                
        # Format: brd - xxxx
        event_id_str = f"{prefix} - {''.join(random.choices(string.digits, k=4))}"
        event_id = None
        
        # Try inserting with banner_path first
        try:
             query = """
                INSERT INTO events 
                (name, date, location, description, event_time, photography_service, data_retention, photographer_id, created_by, status, banner_path, event_uuid)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, 'active', %s, %s)
            """
             params = (name, date, location, description, time, photography_service, data_retention, primary_photographer_id, admin_id_int, banner_path, event_id_str)
             
             if execute_insert:
                  event_id = execute_insert(query, params)
                  
        except Exception as db_err:
             # If error is about missing column, retry without it
             if "Unknown column" in str(db_err) or (hasattr(db_err, 'errno') and db_err.errno == 1054):
                  logger.warning("banner_path column missing in DB, inserting without it")
                  query = """
                    INSERT INTO events 
                    (name, date, location, description, event_time, photography_service, data_retention, photographer_id, created_by, status, event_uuid)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, 'active', %s)
                    """
                  params = (name, date, location, description, time, photography_service, data_retention, primary_photographer_id, admin_id_int, event_id_str)
                  if execute_insert:
                        event_id = execute_insert(query, params)
             else:
                  raise db_err

        if event_id is None and not execute_insert:
            # Fallback for systems without DB access
            event_id = 1001
            logger.warning("Database not available, using mock ID 1001")
            
        logger.info(f"Stored event {event_id} in database")

        # 4. Create user_event relationships (Admin + Photographers)
        try:
            if execute_insert:
                # Admin as organizer
                execute_insert(
                    "INSERT IGNORE INTO user_events (user_id, event_id, role) VALUES (%s, %s, %s)",
                    (admin_id_int, event_id, 'organizer')
                )
                
                # Assign Photographers (New Table + Permissions)
                if p_ids_int:
                    logger.info(f"Assigning {len(p_ids_int)} photographers to event {event_id}")
                    for pid in p_ids_int:
                        # Add to event_photographers linkage table
                        try:
                            result_id = execute_insert(
                                "INSERT IGNORE INTO event_photographers (event_id, photographer_id) VALUES (%s, %s)",
                                (event_id, pid)
                            )
                            logger.info(f"Linked photographer {pid} to event {event_id}, result: {result_id}")
                        except Exception as e:
                            logger.error(f"Failed to link photographer {pid} to event: {e}", exc_info=True)
                            
                        # Add to user_events for permissions
                        try:
                            result_id = execute_insert(
                                "INSERT IGNORE INTO user_events (user_id, event_id, role) VALUES (%s, %s, %s)",
                                (pid, event_id, 'photographer')
                            )
                            logger.info(f"Gave permission to photographer {pid}, result: {result_id}")
                        except Exception as e:
                            logger.error(f"Failed to give permission to photographer {pid}: {e}", exc_info=True)
                else:
                    logger.warning("No photographer IDs to assign")
                            
        except Exception as e:
            logger.warning(f"Could not link users to event: {e}", exc_info=True)

        # 5. Generate QR Code
        # Use strictly requested format for local development
        target_url = f"http://localhost:5173/ZAF/event/{event_id}"
             
        qr = qrcode.QRCode(version=1, error_correction=qrcode.constants.ERROR_CORRECT_H, box_size=10, border=4)
        qr.add_data(target_url)  # Updated to point to event specific landing
        qr.make(fit=True)
        img = qr.make_image(fill_color="black", back_color="white").convert('RGB')
        
        # Add event name text below QR code
        try:
            from PIL import ImageDraw, ImageFont
            
            # Create a new image with extra space at the bottom for text
            width, height = img.size
            text_padding = 60
            new_img = Image.new('RGB', (width, height + text_padding), 'white')
            new_img.paste(img, (0, 0))
            
            draw = ImageDraw.Draw(new_img)
            
            # Try to load a font, fallback to default
            font_size = 24
            try:
                # Common font paths on Windows/Linux
                font_paths = [
                    "C:\\Windows\\Fonts\\arial.ttf",
                    "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
                    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
                ]
                font = None
                for path in font_paths:
                    if os.path.exists(path):
                        font = ImageFont.truetype(path, font_size)
                        break
                if not font:
                    font = ImageFont.load_default()
            except:
                font = ImageFont.load_default()
            
            # Add Event ID text
            id_text = f"ID: {event_id_str}"
            
            # Use textbbox if available (newer PIL), else textsize
            if hasattr(draw, 'textbbox'):
                bbox = draw.textbbox((0, 0), id_text, font=font)
                text_width = bbox[2] - bbox[0]
            else:
                text_width, _ = draw.textsize(id_text, font=font)
                
            x = (width - text_width) // 2
            y = height + 5
            draw.text((x, y), id_text, fill="black", font=font)
            
            # Add Event Name text
            name_text = name[:30] + "..." if len(name) > 30 else name
            name_font_size = 18
            try:
                small_font = ImageFont.truetype(font.path, name_font_size) if hasattr(font, 'path') else font
            except:
                small_font = font
                
            if hasattr(draw, 'textbbox'):
                n_bbox = draw.textbbox((0, 0), name_text, font=small_font)
                n_width = n_bbox[2] - n_bbox[0]
            else:
                n_width, _ = draw.textsize(name_text, font=small_font)
                
            nx = (width - n_width) // 2
            ny = height + 35
            draw.text((nx, ny), name_text, fill="gray", font=small_font)
            
            img = new_img
        except Exception as qr_err:
            logger.error(f"Error adding text to QR code: {qr_err}")
            # Continue with original image if text addition fails
        
        qr_dir = os.path.join(BASE_DIR, "uploads", "qrcodes")
        os.makedirs(qr_dir, exist_ok=True)
        filename = f"event_{event_id}_qr.png"
        file_path = os.path.join(qr_dir, filename)
        img.save(file_path)
        
        relative_path = f"/uploads/qrcodes/{filename}"
        
        # 6. Update QR path in DB
        if execute_insert:
            execute_update_safely("UPDATE events SET qr_code_path = %s WHERE id = %s", (relative_path, event_id))

        # 7. Send notification to ALL assigned photographers
        if p_ids_int:
            for pid in p_ids_int:
                try:
                    # Fetch photographer email
                    if execute_query_safely:
                        p_data = execute_query_safely("SELECT email, full_name FROM users WHERE id = %s", (pid,))
                        if p_data and p_data[0].get('email'):
                            p_email = p_data[0]['email']
                            # Link to photographer login page
                            p_link = "http://localhost:5173/ZAF/photographer/login"
                            background_tasks.add_task(send_photographer_notification, p_email, name, p_link)
                            logger.info(f"Queued notification for photographer {p_email}")
                except Exception as e:
                    logger.error(f"Failed to queue photographer notification for {pid}: {e}")

        return {
            "status": "success",
            "success": True,
            "id": event_id,
            "event_uuid": event_id_str,
            "event_id": event_id_str, # Backward compatibility
            "qr_code_path": relative_path,
            "banner_path": banner_path,
            "message": "Event created successfully with full configuration and QR code"
        }
            
    except mysql.connector.Error as db_err:
        logger.error(f"Database error in consolidated create_event: {db_err}")
        # Identify foreign key violations or other integrity issues
        if db_err.errno == 1452:
            raise HTTPException(status_code=400, detail="Invalid photographer ID or admin ID provided. One or more IDs do not exist in the database.")
        raise HTTPException(status_code=500, detail=f"Database error: {str(db_err)}")
    except Exception as e:
        logger.error(f"Error in consolidated create_event: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))

async def send_photographer_notification(email: str, event_name: str, event_link: str):
    """Background task to send notification to photographer"""
    try:
        script_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "photographer_notification.js")
        subject = f"New Event Assignment: {event_name}"
        
        logger.info(f"Sending photographer notification to {email}")
        
        args = ["node", script_path, email, subject, event_name, event_link]
        
        result = subprocess.run(
            args,
            capture_output=True,
            text=True,
            timeout=30
        )
        
        if result.returncode == 0:
            logger.info(f"Notification successfully sent to {email}")
        else:
            error = result.stderr or result.stdout or "Unknown Node.js error"
            logger.error(f"Node.js notification service failed for {email}: {error}")
            
    except Exception as e:
        logger.error(f"Error in background notification task for {email}: {e}")

@router.post("/photographer/event/{event_id}/complete")
async def mark_upload_complete(event_id: int, background_tasks: BackgroundTasks):
    """
    Mark photographer upload as complete for an event and notify organizer
    """
    logger.info(f"Marking upload complete for event {event_id}")
    
    try:
        if not execute_update_safely or not execute_query_safely:
            raise HTTPException(status_code=500, detail="Database not available")
        
        # Update photos_upload_complete flag to 1
        try:
            execute_update_safely(
                "UPDATE events SET photos_upload_complete = 1 WHERE id = %s",
                (event_id,)
            )
        except Exception as db_err:
            # If column doesn't exist, fall back to status update
            if "Unknown column" in str(db_err) or (hasattr(db_err, 'errno') and db_err.errno == 1054):
                logger.warning("photos_upload_complete column missing, using status field")
                execute_update_safely(
                    "UPDATE events SET status = %s WHERE id = %s",
                    ('upload_complete', event_id)
                )
            else:
                raise db_err
        
        # Fetch event details and organizer info
        event_data = execute_query_safely(
            """
            SELECT e.name, e.created_by, u.email as organizer_email, u.full_name as organizer_name,
                   p.full_name as photographer_name
            FROM events e
            LEFT JOIN users u ON e.created_by = u.id
            LEFT JOIN users p ON e.photographer_id = p.id
            WHERE e.id = %s
            """,
            (event_id,)
        )
        
        if event_data and event_data[0].get('organizer_email'):
            organizer_email = event_data[0]['organizer_email']
            event_name = event_data[0]['name']
            photographer_name = event_data[0].get('photographer_name', 'Photographer')
            
            # Send notification to organizer
            dashboard_url = f"http://localhost:5173/ZAF/organizer/event/{event_id}/dashboard"
            background_tasks.add_task(
                send_organizer_notification,
                organizer_email,
                event_name,
                photographer_name,
                dashboard_url
            )
            logger.info(f"Queued organizer notification for {organizer_email}")
        
        logger.info(f"Successfully marked upload complete for event {event_id}")
        
        return {
            "status": "success",
            "message": "Upload marked as complete",
            "event_id": event_id,
            "photos_upload_complete": 1
        }
        
    except Exception as e:
        logger.error(f"Error marking upload complete for event {event_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))

async def send_organizer_notification(email: str, event_name: str, photographer_name: str, dashboard_url: str):
    """Background task to send notification to organizer"""
    try:
        script_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "organizer_notification.js")
        subject = f"Upload Complete: {event_name}"
        
        logger.info(f"Sending organizer notification to {email}")
        
        args = ["node", script_path, email, subject, event_name, photographer_name, dashboard_url]
        
        result = subprocess.run(
            args,
            capture_output=True,
            text=True,
            timeout=30
        )
        
        if result.returncode == 0:
            logger.info(f"Organizer notification sent successfully to {email}")
        else:
            logger.error(f"Failed to send organizer notification: {result.stderr}")
    except Exception as e:
        logger.error(f"Error in organizer notification task for {email}: {e}")

# -----------------------------
# OTP Authentication Endpoints
# -----------------------------

# Simple in-memory OTP store for demo purposes
# In production, use Redis or DB with expiry
otp_store = {}

@router.post("/auth/send-otp")
async def send_otp(email: str = Form(...), event_id: str = Form(...)):
    """Send OTP to email with robust error handling"""
    try:
        import random
        import socket
        otp = str(random.randint(100000, 999999))
        
        # Store OTP with email as key
        otp_store[email] = otp
        
        # Email Configuration (Load from environment variables)
        smtp_server = os.getenv("SMTP_SERVER", "mail.digitalnexusai.com")
        smtp_port = int(os.getenv("SMTP_PORT", "587"))
        smtp_username = os.getenv("MAIL_USERNAME", "admissions@digitalnexusai.com")
        smtp_password = os.getenv("MAIL_PASSWORD", "Nanite12#")
        
        email_sent = False
        email_error = None
        
        logger.info(f"Attempting to send OTP to {email}")
        logger.info(f"SMTP Config: server={smtp_server}, port={smtp_port}, username={smtp_username}, password={'*' * len(smtp_password) if smtp_password else 'None'}")
        
        if smtp_username and smtp_password:
            try:
                # Use Node.js mail_service.js for actual email sending
                script_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "mail_service.js")
                subject = f"Event Access Code: {otp}"
                
                logger.info(f"Calling Node.js email service: {script_path}")
                result = subprocess.run(
                    ["node", script_path, email, subject, otp],
                    capture_output=True,
                    text=True,
                    timeout=30
                )
                
                if result.returncode == 0:
                    email_sent = True
                    logger.info(f"OTP successfully sent to {email} via Node.js service")
                else:
                    email_error = result.stderr or result.stdout or "Unknown Node.js error"
                    logger.error(f"Node.js email service failed: {email_error}")
                
            except subprocess.TimeoutExpired:
                email_error = "Node.js email service timed out"
                logger.error(email_error)
            except Exception as email_err:
                email_error = f"Failed to call Node.js service: {str(email_err)}"
                logger.error(email_error, exc_info=True)
        else:
            email_error = "SMTP credentials not configured in .env file"
            logger.warning("SMTP Credentials not found. Check MAIL_USERNAME and MAIL_PASSWORD in .env")

        # Always print to console for fallback/debugging
        print(f"============================================")
        print(f"OTP GENERATED FOR {email}: {otp}")
        if email_error:
            print(f"EMAIL ERROR: {email_error}")
        print(f"============================================")
        
        return {
            "status": "success",
            "message": "OTP sent successfully" if email_sent else f"OTP generated (check console). {email_error or ''}",
            "debug_otp": otp,  # Keep for dev convenience
            "email_sent": email_sent,
            "email_error": email_error
        }
    except Exception as e:
        logger.error(f"Error in send_otp endpoint: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Failed to generate OTP: {str(e)}")


@router.post("/auth/verify-otp")
async def verify_otp(email: str = Form(...), otp: str = Form(...)):
    """Verify provided OTP and return attendee ID if registered"""
    try:
        stored_otp = otp_store.get(email)
        
        if stored_otp and stored_otp == otp:
            # Clear OTP after successful use
            del otp_store[email]
            
            # Check if user is already registered for ANY event
            # We return the most recent registration to help them login
            attendee_id = None
            
            if execute_query_safely:
                # Find attendee by email
                result = execute_query_safely(
                    "SELECT id FROM attendees WHERE email = %s ORDER BY created_at DESC LIMIT 1",
                    (email,)
                )
                if result and len(result) > 0:
                    attendee_id = result[0]['id']
            
            # If execute_query (fallback)
            elif execute_query:
                result = execute_query(
                    "SELECT id FROM attendees WHERE email = %s ORDER BY created_at DESC LIMIT 1",
                    (email,)
                )
                if result and len(result) > 0:
                    attendee_id = result[0]['id']

            return {
                "status": "success",
                "message": "OTP verified successfully",
                "verified": True,
                "attendee_id": attendee_id
            }
        else:
            return {
                "status": "error",
                "message": "Invalid OTP",
                "verified": False
            }
    except Exception as e:
        logger.error(f"Error verifying OTP: {e}")
        raise HTTPException(status_code=500, detail="Failed to verify OTP")


async def send_invitation_email(email: str, event_name: str, registration_url: str, qr_code_path: str = None):
    """Background task to send an invitation email via Node.js service"""
    try:
        script_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "invitation_service.js")
        subject = f"You are invited to {event_name}"
        
        args = ["node", script_path, email, subject, event_name, registration_url]
        if qr_code_path:
            args.append(qr_code_path)
            
        logger.info(f"Calling Node.js invitation service for {email} with QR code: {bool(qr_code_path)}")
        result = subprocess.run(
            args,
            capture_output=True,
            text=True,
            timeout=30
        )
        
        if result.returncode == 0:
            logger.info(f"Invitation successfully sent to {email}")
        else:
            error = result.stderr or result.stdout or "Unknown Node.js error"
            logger.error(f"Node.js invitation service failed for {email}: {error}")
            
    except Exception as e:
        logger.error(f"Error in background invitation task for {email}: {e}")


@router.post("/auth/send-invitations")
async def send_invitations(
    background_tasks: BackgroundTasks,
    emails: str = Form(...), 
    event_id: int = Form(...)
):
    """Send event invitations to multiple emails using background tasks"""
    try:
        # 1. Get event details
        event_query = "SELECT name, qr_code_path FROM events WHERE id = %s"
        event_result = None
        if execute_query_safely:
            event_result = execute_query_safely(event_query, (event_id,))
        else:
            event_result = execute_query(event_query, (event_id,))
            
        if not event_result:
            raise HTTPException(status_code=404, detail="Event not found")
            
        event_name = event_result[0]['name']
        qr_rel_path = event_result[0]['qr_code_path']
        
        # Resolve absolute QR code path
        qr_abs_path = None
        if qr_rel_path:
            # relative_path is like "/uploads/qrcodes/event_10_qr.png"
            # BASE_DIR is project root
            # We need to strip the leading slash from the relative path
            clean_rel_path = qr_rel_path.lstrip('/')
            qr_abs_path = os.path.join(BASE_DIR, clean_rel_path)
            if not os.path.exists(qr_abs_path):
                logger.warning(f"QR code file not found at {qr_abs_path}, sending without it")
                qr_abs_path = None
        
        # 2. Construct registration URL
        # For now, using the same URL format as QR code
        registration_url = f"http://localhost:5173/ZAF/event/{event_id}"
        
        # 3. Process emails
        email_list = [e.strip() for e in emails.split(',') if e.strip()]
        if not email_list:
            raise HTTPException(status_code=400, detail="No valid emails provided")
            
        # 4. Add to background tasks
        for email in email_list:
            background_tasks.add_task(send_invitation_email, email, event_name, registration_url, qr_abs_path)
            
        return {
            "status": "success",
            "message": f"Invitations queued for {len(email_list)} recipients",
            "recipients_count": len(email_list)
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in send_invitations: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to queue invitations: {str(e)}")

@router.post("/register-attendee")
async def register_attendee(
    event_id: int = Form(...),
    name: str = Form(...),
    email: str = Form(...),
    phone: str = Form(None),
    selfie: UploadFile = File(...)
):
    """Register an attendee with biometric data"""
    try:
        # 1. Read and Process the Selfie
        contents = await selfie.read()
        nparr = np.frombuffer(contents, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        if img is None:
            raise HTTPException(status_code=400, detail="Invalid image file")
            
        rgb_img = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
        
        # 2. Detect Face & Generate Embedding
        if not load_face_models():
             raise HTTPException(status_code=500, detail="Model loading failed")
        
        embedding = None
        
        # Use InsightFace if available (preferred)
        if USING_INSIGHTFACE and face_app is not None:
            try:
                faces = face_app.get(rgb_img)
                
                if not faces or len(faces) == 0:
                    raise HTTPException(status_code=400, detail="No face detected in selfie. Please try again.")
                
                # Get the largest/most confident face
                face = faces[0]
                embedding = face.embedding
                
                if embedding is None:
                    raise HTTPException(status_code=500, detail="Failed to generate face embedding")
                    
            except HTTPException:
                raise
            except Exception as e:
                logger.error(f"InsightFace detection failed: {e}")
                raise HTTPException(status_code=500, detail=f"Face detection error: {str(e)}")
        
        # Fallback to MTCNN if InsightFace not available
        else:
            if mtcnn is None:
                raise HTTPException(status_code=500, detail="Face detection model not initialized")
                
            pil_img = Image.fromarray(rgb_img)
            boxes, probs = mtcnn.detect(pil_img)
            
            if boxes is None or len(boxes) == 0:
                raise HTTPException(status_code=400, detail="No face detected in selfie. Please try again.")
            
            # Extract face
            face_tensor = mtcnn(pil_img)
            
            if face_tensor is None:
                raise HTTPException(status_code=400, detail="Failed to extract face")
            
            # Generate embedding using resnet
            if resnet is None:
                raise HTTPException(status_code=500, detail="Embedding model not initialized")
                
            with torch.no_grad():
                embedding = resnet(face_tensor.unsqueeze(0).to(device)).cpu().numpy()[0]
            
            if embedding is None:
                raise HTTPException(status_code=500, detail="Failed to generate face embedding")
             
        # 3. Save Data
        # Save embedding to file
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        safe_name = "".join(x for x in name if x.isalnum())
        embedding_filename = f"attendee_{event_id}_{safe_name}_{timestamp}.npy"
        
        # Use a dedicated embeddings directory
        embeddings_dir = os.path.join(BASE_DIR, "embeddings", "attendees")
        os.makedirs(embeddings_dir, exist_ok=True)
        embedding_path = os.path.join(embeddings_dir, embedding_filename)
        
        np.save(embedding_path, embedding)
        
        # Store relative path in DB
        rel_path = os.path.join("embeddings", "attendees", embedding_filename)
        
        # Insert into DB
        query = """
        INSERT INTO attendees (event_id, name, email, phone, face_embedding_path, consent)
        VALUES (%s, %s, %s, %s, %s, TRUE)
        """
        params = (event_id, name, email, phone, rel_path)
        
        attendee_id = 0
        if execute_insert:
            attendee_id = execute_insert(query, params)
            
        # 4. Save the Selfie Image itself for reference (Optional but good)
        uploads_dir = os.path.join(BASE_DIR, "uploads", "attendees")
        os.makedirs(uploads_dir, exist_ok=True)
        selfie_filename = f"selfie_{attendee_id}_{timestamp}.jpg"
        selfie_path = os.path.join(uploads_dir, selfie_filename)
        
        # Convert rgb_img back to PIL for saving
        selfie_pil = Image.fromarray(rgb_img)
        selfie_pil.save(selfie_path)
        
        return {
            "status": "success", 
            "attendee_id": attendee_id, 
            "message": "Registration successful",
            "face_detected": True
        }

    except Exception as e:
        logger.error(f"Registration error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/attendees/{attendee_id}")
async def get_attendee(attendee_id: int):
    """Get attendee details by ID"""
    if not execute_query_safely:
        raise HTTPException(status_code=503, detail="Database not available")
        
    try:
        query = "SELECT id, name, email, phone, created_at FROM attendees WHERE id = %s"
        
        # Determine if we have execute_query_safely or execute_query
        # The codebase uses both pattern inconsistently, checking what's available
        result = None
        if execute_query_safely:
             result = execute_query_safely(query, (attendee_id,))
        else:
             result = execute_query(query, (attendee_id,))
             
        if not result or len(result) == 0:
            raise HTTPException(status_code=404, detail="Attendee not found")
            
        attendee = result[0]
        return {
            "status": "success",
            "attendee": {
                "id": attendee['id'],
                "name": attendee['name'],
                "email": attendee['email'],
                "phone": attendee['phone'],
                "created_at": attendee['created_at'].isoformat() if attendee.get('created_at') else None
            }
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching attendee: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# -----------------------------
# Organizer Auth & Dashboard Endpoints
# -----------------------------

import hashlib

def hash_password(password: str) -> str:
    # simple hash for POC
    return hashlib.sha256(password.encode()).hexdigest()

@router.post("/organizer/register")
async def register_organizer(
    name: str = Form(...),
    organization: str = Form(...),
    email: str = Form(...),
    password: str = Form(...),
    role: str = Form("organizer")
):
    """Register a new organizer or photographer"""
    try:
        # Check if email exists
        # In a real app, query first. Here relying on DB unique constraint or catch error.
        
        hashed_pw = hash_password(password)
        # Simple username generation (ensure unique if possible, or use email as identifier)
        email_prefix = email.split('@')[0]
        hash_suffix = hashlib.md5(email.encode()).hexdigest()[:4]
        
        # Ensure photographers get the keyword in their username for discovery
        if role == 'photographer':
            username = f"{email_prefix}_photographer_{hash_suffix}"
        else:
            username = f"{email_prefix}_{hash_suffix}"
        
        query = """
        INSERT INTO users (username, email, password_hash, full_name, organization, is_active)
        VALUES (%s, %s, %s, %s, %s, 1)
        """
        params = (username, email, hashed_pw, name, organization)
        
        if execute_insert:
            user_id = execute_insert(query, params)
            logger.info(f"Registered {role} {user_id}: {email} as {username}")
            return {"status": "success", "user_id": user_id, "message": "Registration successful"}
        else:
            return {"status": "error", "message": "Database write failed"}
            
    except Exception as e:
        logger.error(f"Registration error: {e}")
        # likely duplicate entry
        if "Duplicate entry" in str(e):
             raise HTTPException(status_code=400, detail="Email already registered")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/organizer/login")
async def login_organizer(
    email: str = Form(...),
    password: str = Form(...)
):
    """Login organizer"""
    try:
        hashed_pw = hash_password(password)
        
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = "SELECT id, full_name, email, organization, username FROM users WHERE (email = %s OR username = %s) AND password_hash = %s"
        cursor.execute(query, (email, email, hashed_pw))
        user = cursor.fetchone()
        
        cursor.close()
        conn.close()
        
        if user:
            return {
                "status": "success",
                "user": user,
                "message": "Login successful"
            }
        else:
            raise HTTPException(status_code=401, detail="Invalid credentials")
            
    except HTTPException as he:
        raise he
    except Exception as e:
        logger.error(f"Login error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/events/{event_id}")
async def get_event_by_id(event_id: int):
    """Get a single event by ID with stats"""
    try:
        if not has_database:
            raise HTTPException(status_code=503, detail="Database not available")
            
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
        SELECT e.*, 
               u.full_name as photographer_name,
               u.email as photographer_email,
               (SELECT COUNT(*) FROM attendees a WHERE a.event_id = e.id) as attendee_count,
               (SELECT COUNT(*) FROM photos p WHERE p.event_id = e.id) as photo_count,
               (SELECT COUNT(*) FROM faces f JOIN photos p ON f.photo_id = p.id WHERE p.event_id = e.id) as face_count,
               (SELECT COUNT(*) FROM people_clusters pc WHERE pc.event_id = e.id) as cluster_count
        FROM events e 
        LEFT JOIN users u ON e.photographer_id = u.id
        WHERE e.id = %s
        """
        
        cursor.execute(query, (event_id,))
        event = cursor.fetchone()
        
        cursor.close()
        conn.close()
        
        if not event:
            raise HTTPException(status_code=404, detail="Event not found")
        
        # Format dates as ISO strings
        if event.get('date'):
            event['date'] = str(event['date'])
        if event.get('created_at'):
            event['created_at'] = event['created_at'].isoformat()
        if event.get('updated_at'):
            event['updated_at'] = event['updated_at'].isoformat()
        
        return {"status": "success", "event": event}
    except HTTPException as he:
        raise he
    except Exception as e:
        logger.error(f"Error fetching event: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/organizer/events/{user_id}")
async def get_organizer_events(user_id: int):
    """Get all events for an organizer"""
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
        SELECT e.*, 
               u.full_name as photographer_name,
               u.email as photographer_email,
               (SELECT COUNT(*) FROM attendees a WHERE a.event_id = e.id) as attendee_count,
               (SELECT COUNT(*) FROM photos p WHERE p.event_id = e.id) as photo_count,
               (SELECT COUNT(*) FROM faces f JOIN photos p ON f.photo_id = p.id WHERE p.event_id = e.id) as face_count,
               (SELECT COUNT(*) FROM people_clusters pc WHERE pc.event_id = e.id) as cluster_count
        FROM events e 
        LEFT JOIN users u ON e.photographer_id = u.id
        WHERE e.created_by = %s 
        ORDER BY e.date DESC
        """
        
        cursor.execute(query, (user_id,))
        events = cursor.fetchall()
        
        cursor.close()
        conn.close()
        
        # Format dates as ISO strings
        for event in events:
            if event.get('date'):
                event['date'] = str(event['date'])
            if event.get('created_at'):
                event['created_at'] = event['created_at'].isoformat()
            if event.get('updated_at'):
                event['updated_at'] = event['updated_at'].isoformat()
        
        return {
            "status": "success",
            "events": events,
            "count": len(events)
        }
    except Exception as e:
        logger.error(f"Error fetching organizer events: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/photographer/events/{user_id}")
async def get_photographer_events(user_id: int):
    """Get all events assigned to a photographer"""
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
        SELECT e.*, 
               (SELECT COUNT(*) FROM photos p WHERE p.event_id = e.id) as photo_count
        FROM events e
        LEFT JOIN user_events ue ON e.id = ue.event_id
        WHERE (e.photographer_id = %s) 
           OR (ue.user_id = %s AND ue.role = 'photographer')
        GROUP BY e.id
        ORDER BY e.date DESC
        """
        
        cursor.execute(query, (user_id, user_id))
        events = cursor.fetchall()
        
        cursor.close()
        conn.close()
        
        # Format dates
        for event in events:
            if event.get('date'):
                event['date'] = str(event['date'])
            if event.get('created_at'):
                event['created_at'] = event['created_at'].isoformat()
            if event.get('updated_at'):
                event['updated_at'] = event['updated_at'].isoformat()
        
        return {
            "status": "success",
            "events": events,
            "count": len(events)
        }
    except Exception as e:
        logger.error(f"Error fetching photographer events: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.put("/events/{event_id}/status")
async def update_event_status(event_id: int, status: str = Form(...)):
    """Toggle event status (active/closed)"""
    try:
        if execute_update_safely:
            execute_update_safely("UPDATE events SET status = %s WHERE id = %s", (status, event_id))
            return {"status": "success", "message": f"Event status updated to {status}"}
        else:
            raise HTTPException(status_code=503, detail="Database not available")
    except Exception as e:
        logger.error(f"Error updating event status: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/events/{event_id}/uploads")
async def get_event_uploads(event_id: int):
    """Get upload history for an event"""
    try:
        if not has_database:
            return {"status": "success", "uploads": []}
            
        uploads = execute_query(
            """SELECT id, folder_name, status, progress, total_photos, 
                      photos_uploaded, photos_failed, created_at, completed_at
               FROM upload_jobs 
               WHERE event_id = %s 
               ORDER BY created_at DESC
               LIMIT 50""",
            (event_id,)
        )
        
        # Format timestamps
        for upload in uploads:
            if upload.get('created_at'):
                upload['created_at'] = upload['created_at'].isoformat()
            if upload.get('completed_at'):
                upload['completed_at'] = upload['completed_at'].isoformat()
        
        return {"status": "success", "uploads": uploads or []}
    except Exception as e:
        logger.error(f"Error fetching upload history: {e}")
        return {"status": "success", "uploads": []}

@router.get("/events/{event_id}/download-zip")
async def download_event_photos_zip(event_id: int):
    """
    Generate and download a ZIP file containing all photos for an event.
    """
    if not has_database:
        raise HTTPException(status_code=503, detail="Database not available")
        
    try:
        # Get all photo paths for the event
        photos = execute_query(
            "SELECT file_path, original_filename FROM photos WHERE event_id = %s",
            (event_id,)
        )
        
        if not photos:
            # If no photos, consider checking if event exists
            event = execute_query("SELECT id FROM events WHERE id = %s", (event_id,))
            if not event:
                raise HTTPException(status_code=404, detail="Event not found")
            raise HTTPException(status_code=404, detail="No photos found for this event")
            
        # Create in-memory ZIP
        zip_buffer = io.BytesIO()
        BASE_DIR_PARENT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        
        with zipfile.ZipFile(zip_buffer, "a", zipfile.ZIP_DEFLATED, False) as zip_file:
            for photo in photos:
                # Construct absolute path
                file_path = photo['file_path']
                if not os.path.isabs(file_path):
                     full_path = os.path.join(BASE_DIR_PARENT, file_path)
                else:
                    full_path = file_path
                    
                if os.path.exists(full_path):
                    # Add file to zip
                    zip_file.write(full_path, arcname=photo['original_filename'] or os.path.basename(file_path))
                else:
                    logger.warning(f"Photo file not found: {full_path}")
        
        # Seek to beginning of stream
        zip_buffer.seek(0)
        
        # Determine filename
        event = execute_query("SELECT name FROM events WHERE id = %s", (event_id,))
        event_name = event[0]['name'] if event else f"event_{event_id}"
        safe_name = "".join([c for c in event_name if c.isalnum() or c in (' ', '-', '_')]).strip().replace(' ', '_')
        zip_filename = f"{safe_name}_photos.zip"
        
        return StreamingResponse(
            zip_buffer, 
            media_type="application/zip", 
            headers={"Content-Disposition": f"attachment; filename={zip_filename}"}
        )
        
    except Exception as e:
        logger.error(f"Error generating ZIP: {e}")
        raise HTTPException(status_code=500, detail=str(e))


class PhotoIdsRequest(BaseModel):
    photo_ids: List[int]
    filename: Optional[str] = "photos"


@router.post("/photos/download-zip")
async def download_photos_by_ids(request: PhotoIdsRequest):
    """Download photos by their IDs as a ZIP file"""
    try:
        if not request.photo_ids or len(request.photo_ids) == 0:
            raise HTTPException(status_code=400, detail="No photo IDs provided")
        
        # Query photos by IDs
        placeholders = ', '.join(['%s'] * len(request.photo_ids))
        query = f"""
            SELECT id, file_path, original_filename
            FROM photos
            WHERE id IN ({placeholders})
        """
        
        photos = execute_query(query, tuple(request.photo_ids))
        
        if not photos:
            raise HTTPException(status_code=404, detail="No photos found with provided IDs")
        
        logger.info(f"Creating ZIP for {len(photos)} photos")
        
        # Create in-memory ZIP
        zip_buffer = io.BytesIO()
        
        with zipfile.ZipFile(zip_buffer, "a", zipfile.ZIP_DEFLATED, False) as zip_file:
            for idx, photo in enumerate(photos):
                file_path = photo.get('file_path', '')
                
                # Handle relative paths
                if not os.path.isabs(file_path):
                    full_path = os.path.join(BASE_DIR, file_path)
                else:
                    full_path = file_path
                
                if os.path.exists(full_path):
                    # Use original filename or generate one
                    original_name = photo.get('original_filename') or f"photo_{idx+1}.jpg"
                    # Ensure unique names by adding index if needed
                    arcname = f"{idx+1:03d}_{original_name}"
                    zip_file.write(full_path, arcname=arcname)
                else:
                    logger.warning(f"Photo file not found: {full_path}")
        
        zip_buffer.seek(0)
        
        # Clean filename
        safe_name = "".join([c for c in request.filename if c.isalnum() or c in (' ', '-', '_')]).strip().replace(' ', '_')
        zip_filename = f"{safe_name}_photos.zip"
        
        return StreamingResponse(
            zip_buffer,
            media_type="application/zip",
            headers={"Content-Disposition": f"attachment; filename={zip_filename}"}
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error generating ZIP by photo IDs: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/organizer/photographers")
async def get_photographers():
    """Get all registered photographers"""
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        
        # Return users who have 'photographer' role or are marked as photographers
        query = """
        SELECT DISTINCT u.id, u.full_name, u.username, u.email 
        FROM users u
        LEFT JOIN user_events ue ON u.id = ue.user_id
        WHERE ue.role = 'photographer' 
           OR u.username LIKE '%photographer%'
           OR u.organization LIKE '%Studio%'
           OR u.organization LIKE '%Photo%'
           OR u.full_name LIKE '%Satya%'
           OR u.full_name LIKE '%Nikkei%'
        """
        
        cursor.execute(query)
        photographers = cursor.fetchall()
        
        cursor.close()
        conn.close()
        
        return {
            "status": "success",
            "photographers": photographers or [],
            "count": len(photographers) if photographers else 0
        }
    except Exception as e:
        logger.error(f"Error fetching photographers: {e}")
        return {"status": "error", "message": str(e), "photographers": []}


@router.get("/organizer/photographers/{event_id}")
async def get_photographers_by_event(event_id: int):
    """Get photographers for a specific event, separating assigned vs available"""
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        
        # Get photographers assigned to this event through multiple sources:
        # 1. user_events table with role='photographer'
        # 2. events.photographer_id
        # 3. upload_jobs for this event
        assigned_query = """
        SELECT DISTINCT u.id, u.full_name, u.username, u.email, 'photographer' as role
        FROM users u
        WHERE u.id IN (
            -- From user_events table
            SELECT ue.user_id FROM user_events ue 
            WHERE ue.event_id = %s AND ue.role = 'photographer'
            UNION
            -- From events.photographer_id
            SELECT e.photographer_id FROM events e 
            WHERE e.id = %s AND e.photographer_id IS NOT NULL
        )
        """
        cursor.execute(assigned_query, (event_id, event_id))
        assigned_photographers = cursor.fetchall()
        assigned_ids = [p['id'] for p in assigned_photographers]
        
        # Get all other photographers not assigned to this event
        if assigned_ids:
            placeholders = ','.join(['%s'] * len(assigned_ids))
            other_query = f"""
            SELECT DISTINCT u.id, u.full_name, u.username, u.email
            FROM users u
            LEFT JOIN user_events ue ON u.id = ue.user_id
            WHERE (ue.role = 'photographer' OR u.username LIKE '%photographer%')
              AND u.id NOT IN ({placeholders})
            """
            cursor.execute(other_query, tuple(assigned_ids))
        else:
            other_query = """
            SELECT DISTINCT u.id, u.full_name, u.username, u.email
            FROM users u
            LEFT JOIN user_events ue ON u.id = ue.user_id
            WHERE ue.role = 'photographer' OR u.username LIKE '%photographer%'
            """
            cursor.execute(other_query)
        
        other_photographers = cursor.fetchall()
        
        cursor.close()
        conn.close()
        
        return {
            "status": "success",
            "event_id": event_id,
            "assigned": assigned_photographers or [],
            "available": other_photographers or [],
            "assigned_count": len(assigned_photographers) if assigned_photographers else 0,
            "available_count": len(other_photographers) if other_photographers else 0
        }
    except Exception as e:
        logger.error(f"Error fetching photographers for event {event_id}: {e}")
        return {"status": "error", "message": str(e), "assigned": [], "available": []}


@router.post("/organizer/photographers/{event_id}/assign")
async def assign_photographer_to_event(event_id: int, photographer_id: int = Form(...)):
    """Assign a photographer to an event"""
    try:
        conn = get_connection()
        cursor = conn.cursor()
        
        cursor.execute(
            "INSERT IGNORE INTO user_events (user_id, event_id, role) VALUES (%s, %s, %s)",
            (photographer_id, event_id, 'photographer')
        )
        conn.commit()
        
        cursor.close()
        conn.close()
        
        return {"status": "success", "message": "Photographer assigned to event"}
    except Exception as e:
        logger.error(f"Error assigning photographer: {e}")
        return {"status": "error", "message": str(e)}


@router.delete("/organizer/photographers/{event_id}/remove/{photographer_id}")
async def remove_photographer_from_event(event_id: int, photographer_id: int):
    """Remove a photographer from an event assignment"""
    try:
        logger.info(f"Attempting to remove photographer {photographer_id} from event {event_id}")
        
        conn = get_connection()
        cursor = conn.cursor()
        
        # 1. Check if the assignment exists
        cursor.execute(
            "SELECT * FROM user_events WHERE user_id = %s AND event_id = %s",
            (photographer_id, event_id)
        )
        existing = cursor.fetchall()
        logger.info(f"Found {len(existing)} matching user_events records before deletion")

        # 2. Remove from user_events - try without role constraint first to be sure
        cursor.execute(
            "DELETE FROM user_events WHERE user_id = %s AND event_id = %s",
            (photographer_id, event_id)
        )
        deleted_count = cursor.rowcount
        logger.info(f"Deleted {deleted_count} rows from user_events")
        
        # 3. Check if they are the main photographer for the event
        cursor.execute(
            "UPDATE events SET photographer_id = NULL WHERE id = %s AND photographer_id = %s",
             (event_id, photographer_id)
        )
        updated_count = cursor.rowcount
        logger.info(f"Updated {updated_count} rows in events table (main photographer)")
        
        conn.commit()
        cursor.close()
        conn.close()
        
        if deleted_count == 0 and updated_count == 0:
             logger.warning(f"No records were modified for removal of photographer {photographer_id} from event {event_id}")
        
        return {"status": "success", "message": "Photographer removed from event", "deleted": deleted_count, "updated": updated_count}
    except Exception as e:
        logger.error(f"Error removing photographer: {e}")
        return {"status": "error", "message": str(e)}


@router.get("/attendee/{attendee_id}/photos")
async def get_attendee_photos_v2(attendee_id: str, event_id: str = None):
    """
    Get photos associated with a specific attendee using face matching.
    Compares attendee's stored face embedding against event photos.
    """
    try:
        logger.info(f"Fetching photos for attendee: {attendee_id}, event: {event_id}")
        
        # Parse attendee ID (handle "attendee-123" format)
        aid = attendee_id
        if 'attendee-' in str(attendee_id):
            aid = attendee_id.replace('attendee-', '')
        
        try:
            aid = int(aid)
        except ValueError:
            logger.warning(f"Non-numeric attendee ID: {attendee_id}")
            # Fall back to demo mode for non-numeric IDs
            return await get_attendee_photos_demo(event_id)
        
        # Get attendee's stored face embedding path
        attendee_query = "SELECT id, name, email, face_embedding_path FROM attendees WHERE id = %s"
        attendee_result = None
        
        if execute_query_safely:
            attendee_result = execute_query_safely(attendee_query, (aid,))
        elif execute_query:
            attendee_result = execute_query(attendee_query, (aid,))
        
        if not attendee_result or len(attendee_result) == 0:
            logger.warning(f"Attendee {aid} not found in database")
            return {"status": "error", "message": "Attendee not found", "faces": [], "total": 0}
        
        attendee = attendee_result[0]
        attendee_name = attendee.get('name', 'Unknown')
        embedding_path = attendee.get('face_embedding_path')
        
        logger.info(f"Found attendee: {attendee_name}, embedding: {embedding_path}")
        
        # If no embedding stored, return empty
        if not embedding_path:
            logger.warning(f"No face embedding for attendee {aid}")
            return {
                "status": "success",
                "message": "No face data registered",
                "attendee_name": attendee_name,
                "faces": [],
                "total": 0
            }
        
        # Load stored embedding
        full_embedding_path = os.path.join(BASE_DIR, embedding_path)
        if not os.path.exists(full_embedding_path):
            logger.warning(f"Embedding file not found: {full_embedding_path}")
            # Try to find via cluster matching instead
            return await get_attendee_photos_by_cluster(aid, event_id, attendee_name)
        
        attendee_embedding = np.load(full_embedding_path)
        logger.info(f"Loaded attendee embedding, shape: {attendee_embedding.shape}")
        
        # Build query for faces with embeddings in the event
        event_filter = ""
        query_params = ()
        
        if event_id:
            event_filter = "AND p.event_id = %s"
            query_params = (event_id,)
        
        faces_query = f"""
            SELECT f.id as face_id, f.embedding_path, f.confidence, f.person_cluster_id,
                   p.id as photo_id, p.file_path, p.original_filename, p.upload_date
            FROM faces f
            JOIN photos p ON f.photo_id = p.id
            WHERE f.embedding_path IS NOT NULL {event_filter}
            ORDER BY p.upload_date DESC
        """
        
        faces = None
        if execute_query_safely:
            faces = execute_query_safely(faces_query, query_params)
        elif execute_query:
            faces = execute_query(faces_query, query_params)
        
        if not faces:
            logger.info("No faces with embeddings found in event")
            return {
                "status": "success",
                "attendee_name": attendee_name,
                "faces": [],
                "total": 0,
                "message": "No processed photos found yet"
            }
        
        logger.info(f"Found {len(faces)} faces to match against")
        
        # Match faces using cosine similarity
        SIMILARITY_THRESHOLD = 0.55  # Lower threshold for more matches
        matched_faces = []
        
        for face in faces:
            try:
                face_embedding_path = face.get('embedding_path')
                if not face_embedding_path:
                    continue
                    
                full_face_path = os.path.join(BASE_DIR, face_embedding_path)
                if not os.path.exists(full_face_path):
                    continue
                    
                face_embedding = np.load(full_face_path)
                
                # Cosine similarity
                dot_product = np.dot(attendee_embedding.flatten(), face_embedding.flatten())
                norm_product = np.linalg.norm(attendee_embedding) * np.linalg.norm(face_embedding)
                
                if norm_product > 0:
                    similarity = dot_product / norm_product
                    
                    if similarity >= SIMILARITY_THRESHOLD:
                        matched_faces.append({
                            **face,
                            'similarity': float(similarity)
                        })
                        logger.debug(f"Match found: face {face['face_id']} with similarity {similarity:.3f}")
                        
            except Exception as match_err:
                logger.warning(f"Error matching face {face.get('face_id')}: {match_err}")
                continue
        
        logger.info(f"Found {len(matched_faces)} matching faces for attendee {aid}")
        
        # Sort by similarity descending
        matched_faces.sort(key=lambda x: x.get('similarity', 0), reverse=True)
        
        # Format for Frontend
        formatted_faces = []
        for face in matched_faces:
            path = face['file_path'].replace('\\', '/')
            if not path.startswith('/'):
                path = '/' + path
            
            formatted_faces.append({
                "id": face['face_id'],
                "photo_id": face['photo_id'],
                "photo_url": path,
                "url": path,
                "thumbnail_url": path,
                "original_filename": face.get('original_filename', ''),
                "confidence": face.get('confidence', 0),
                "similarity": face.get('similarity', 0)
            })
        
        return {
            "status": "success",
            "attendee_name": attendee_name,
            "faces": formatted_faces,
            "matched_photos": formatted_faces,
            "total": len(formatted_faces)
        }

    except Exception as e:
        logger.error(f"Error getting attendee photos: {e}", exc_info=True)
        return {
            "status": "error",
            "message": str(e),
            "faces": [],
            "total": 0
        }


async def get_attendee_photos_demo(event_id: str = None):
    """Fallback demo mode - returns photos from cluster 1"""
    demo_cluster_id = 1
    
    faces = []
    query = """
        SELECT f.id as face_id, f.confidence, 
               p.id as photo_id, p.file_path, p.original_filename, p.upload_date
        FROM faces f
        JOIN photos p ON f.photo_id = p.id
        WHERE f.person_cluster_id = %s
        ORDER BY p.upload_date DESC
        LIMIT 50
    """
    
    if execute_query_safely:
        faces = execute_query_safely(query, (demo_cluster_id,))
    elif execute_query:
        faces = execute_query(query, (demo_cluster_id,))
    
    formatted_faces = []
    if faces:
        for face in faces:
            path = face['file_path'].replace('\\', '/')
            if not path.startswith('/'):
                path = '/' + path
            formatted_faces.append({
                "id": face['face_id'],
                "photo_id": face['photo_id'],
                "photo_url": path,
                "url": path,
                "thumbnail_url": path,
                "original_filename": face.get('original_filename', ''),
                "confidence": face.get('confidence', 0)
            })
    
    return {
        "status": "success",
        "attendee_name": "Demo User",
        "faces": formatted_faces,
        "total": len(formatted_faces)
    }


async def get_attendee_photos_by_cluster(attendee_id: int, event_id: str, attendee_name: str):
    """Alternative: Get photos if attendee is linked to a cluster"""
    logger.info(f"Trying cluster-based lookup for attendee {attendee_id}")
    
    # Check if there's a cluster linked to this attendee
    # This would require an attendee_cluster mapping table
    # For now, return empty
    return {
        "status": "success",
        "attendee_name": attendee_name,
        "faces": [],
        "total": 0,
        "message": "Photos will appear after event processing"
    }


# -----------------------------
# Standalone App Execution
# -----------------------------

# Create a FastAPI app instance to allow running this module directly
try:
    from fastapi import FastAPI
    from fastapi.middleware.cors import CORSMiddleware
    
    app = FastAPI(
        title="Face Recognition API",
        description="Standalone Face Recognition API",
        version="1.0.0"
    )
    
    # Configure CORS
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    
    # Include the router
    app.include_router(router)
    
    # Also mount uploads for standalone mode
    import os
    from fastapi.staticfiles import StaticFiles
    
    uploads_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "uploads")
    if os.path.exists(uploads_dir):
        app.mount("/uploads", StaticFiles(directory=uploads_dir, html=True), name="uploads")
    
    logger.info("Standalone app configured with router")

except Exception as e:
    logger.error(f"Failed to create standalone app: {e}")

