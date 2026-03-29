"""
Build a reference face model (.pkl) with 512-dim embeddings.

Scans a directory of reference face images organised as:
    reference_faces/
        person_1/
            face1.jpg
            face2.jpg
        person_2/
            face1.jpg
        ...

Each person folder must contain at least one face image.
The script uses the same model the pipeline uses (InsightFace → FaceNet fallback)
so embed dims match at runtime.

Usage:
    cd C:\\photo-clustering\\ai-vision-architecture\\backend
    python scripts/build_reference_model.py [--input-dir reference_faces] [--output models/face_chinese_whispers_model.pkl]
"""

import os
import sys
import cv2
import pickle
import argparse
import logging
import numpy as np

# Ensure backend root is importable
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from ai_api.services.face_service import face_service

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)-7s %(message)s")
logger = logging.getLogger("build_reference_model")

VALID_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}


def build_model(input_dir: str, output_path: str):
    if not os.path.isdir(input_dir):
        logger.error(f"Input directory not found: {input_dir}")
        sys.exit(1)

    # Load face models (same as pipeline)
    logger.info("Loading face models (this may take a minute)...")
    if not face_service.load_models():
        logger.error("Failed to load face models!")
        sys.exit(1)
    logger.info(f"Face model backend: {face_service._backend}")

    person_dirs = sorted(
        d for d in os.listdir(input_dir)
        if os.path.isdir(os.path.join(input_dir, d))
    )

    if not person_dirs:
        logger.error(f"No person subdirectories found in {input_dir}")
        sys.exit(1)

    all_embeddings = []
    all_labels = []
    all_names = []
    all_image_paths = []

    for person_name in person_dirs:
        person_path = os.path.join(input_dir, person_name)
        images = sorted(
            f for f in os.listdir(person_path)
            if os.path.splitext(f)[1].lower() in VALID_EXTENSIONS
        )

        if not images:
            logger.warning(f"No images found for {person_name}, skipping")
            continue

        person_embeddings = []
        for img_name in images:
            img_path = os.path.join(person_path, img_name)
            img = cv2.imread(img_path)
            if img is None:
                logger.warning(f"  Cannot read: {img_path}")
                continue

            face_record = face_service.get_embedding(img)
            if face_record is None:
                logger.warning(f"  No face detected in: {img_path}")
                continue

            emb = face_record["embedding"]
            emb = emb / (np.linalg.norm(emb) + 1e-10)
            person_embeddings.append(emb.astype(np.float32))

            all_embeddings.append(emb.astype(np.float32))
            all_labels.append(person_name)
            all_names.append(person_name)
            all_image_paths.append(os.path.relpath(img_path, input_dir))

            logger.info(f"  ✅ {person_name}/{img_name} — embedding dim={emb.shape[0]}")

        if person_embeddings:
            centroid = np.mean(person_embeddings, axis=0)
            centroid = centroid / (np.linalg.norm(centroid) + 1e-10)
            logger.info(
                f"  {person_name}: {len(person_embeddings)} faces, "
                f"intra-similarity range: "
                f"{_intra_similarity_range(person_embeddings)}"
            )

    if not all_embeddings:
        logger.error("No valid face embeddings extracted!")
        sys.exit(1)

    embeddings_array = np.array(all_embeddings, dtype=np.float32)

    # Cross-person similarity check
    _cross_person_report(all_embeddings, all_labels)

    model_data = {
        "embeddings": embeddings_array,
        "labels": all_labels,
        "names": sorted(set(all_names)),
        "image_paths": all_image_paths,
        "model": "Chinese Whispers Face Clustering",
        "version": "2.0",
        "embedding_dim": int(embeddings_array.shape[1]),
        "backend": face_service._backend,
    }

    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    with open(output_path, "wb") as f:
        pickle.dump(model_data, f)

    logger.info(f"\n{'='*60}")
    logger.info(f"Reference model saved to: {output_path}")
    logger.info(f"  People: {len(set(all_names))}")
    logger.info(f"  Total embeddings: {len(all_embeddings)}")
    logger.info(f"  Embedding dim: {embeddings_array.shape[1]}")
    logger.info(f"  Backend: {face_service._backend}")
    logger.info(f"{'='*60}")


def _intra_similarity_range(embeddings):
    if len(embeddings) < 2:
        return "N/A (single image)"
    sims = []
    for i in range(len(embeddings)):
        for j in range(i + 1, len(embeddings)):
            sims.append(float(np.dot(embeddings[i], embeddings[j])))
    return f"{min(sims):.3f} – {max(sims):.3f}"


def _cross_person_report(all_embeddings, all_labels):
    unique_labels = sorted(set(all_labels))
    if len(unique_labels) < 2:
        return
    logger.info("\nCross-person similarity (should be < 0.40):")
    centroids = {}
    for label in unique_labels:
        embs = [e for e, l in zip(all_embeddings, all_labels) if l == label]
        c = np.mean(embs, axis=0)
        centroids[label] = c / (np.linalg.norm(c) + 1e-10)

    for i, a in enumerate(unique_labels):
        for b in unique_labels[i + 1:]:
            sim = float(np.dot(centroids[a], centroids[b]))
            flag = " ⚠️ HIGH" if sim > 0.40 else ""
            logger.info(f"  {a} ↔ {b}: {sim:.3f}{flag}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Build reference face model")
    parser.add_argument(
        "--input-dir",
        default=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "reference_faces"),
        help="Path to reference_faces/ directory",
    )
    parser.add_argument(
        "--output",
        default=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "models", "face_chinese_whispers_model.pkl"),
        help="Output .pkl path",
    )
    args = parser.parse_args()
    build_model(args.input_dir, args.output)
