"""
Reference Face Service — loads trained reference embeddings from the .pkl model
and provides identity-seeded matching for the clustering pipeline.
"""

import os
import pickle
import logging
import numpy as np
from typing import Dict, List, Optional, Tuple

logger = logging.getLogger("reference_face_service")

# Path to the reference model
BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DEFAULT_MODEL_PATH = os.path.join(BASE_DIR, "models", "face_chinese_whispers_model.pkl")

# Minimum cosine similarity to consider an embedding as matching a reference face
REFERENCE_MATCH_THRESHOLD = float(os.getenv("REFERENCE_MATCH_THRESHOLD", "0.45"))


class ReferenceFaceService:
    def __init__(self):
        self._loaded = False
        self._model_data: Optional[dict] = None
        self._embeddings: Optional[np.ndarray] = None  # shape (N, dim)
        self._labels: Optional[List[str]] = None
        self._names: Optional[List[str]] = None  # unique person names
        self._centroids: Dict[str, np.ndarray] = {}  # person_name → centroid

    def load(self, model_path: str = None) -> bool:
        """Load the reference face model from disk."""
        if self._loaded:
            return True

        path = model_path or DEFAULT_MODEL_PATH
        if not os.path.exists(path):
            logger.warning(f"Reference model not found at {path} — running without reference faces")
            return False

        try:
            with open(path, "rb") as f:
                data = pickle.load(f)

            self._model_data = data
            self._embeddings = np.array(data["embeddings"], dtype=np.float32)
            self._labels = data["labels"]
            self._names = list(data.get("names") or sorted(set(self._labels)))

            # Compute per-person centroids
            self._centroids = {}
            for name in self._names:
                person_embs = self._embeddings[
                    [i for i, l in enumerate(self._labels) if l == name]
                ]
                centroid = np.mean(person_embs, axis=0)
                self._centroids[name] = centroid / (np.linalg.norm(centroid) + 1e-10)

            self._loaded = True
            embed_dim = int(data.get("embedding_dim") or (self._embeddings.shape[1] if len(self._embeddings) > 0 else 0))
            backend = data.get("backend", "unknown")
            version = data.get("version", "legacy")
            logger.info(
                f"Reference model loaded: {len(self._names)} people, "
                f"{len(self._embeddings)} embeddings, dim={embed_dim}, "
                f"backend={backend}, version={version}"
            )
            return True

        except Exception as e:
            logger.error(f"Failed to load reference model: {e}")
            return False

    @property
    def is_loaded(self) -> bool:
        return self._loaded

    @property
    def embedding_dim(self) -> int:
        if self._embeddings is not None and len(self._embeddings) > 0:
            return int(self._embeddings.shape[1])
        return 0

    @property
    def person_names(self) -> List[str]:
        return self._names or []

    @property
    def centroids(self) -> Dict[str, np.ndarray]:
        return self._centroids

    def get_reference_embeddings(self) -> Dict[str, List[np.ndarray]]:
        """Return all reference embeddings grouped by person name."""
        if not self._loaded:
            return {}
        result: Dict[str, List[np.ndarray]] = {}
        for name in self._names:
            result[name] = [
                self._embeddings[i]
                for i, l in enumerate(self._labels)
                if l == name
            ]
        return result

    def match_embedding(
        self, embedding: np.ndarray, threshold: float = None
    ) -> Tuple[Optional[str], float]:
        """
        Match a single embedding against all reference centroids.
        Returns (person_name, similarity) or (None, best_similarity).
        """
        if not self._loaded or not self._centroids:
            return None, 0.0

        if len(embedding) != self.embedding_dim:
            logger.warning(
                f"Dimension mismatch in match_embedding: embedding dim {len(embedding)} "
                f"!= reference dim {self.embedding_dim}. Skipping match."
            )
            return None, 0.0

        thresh = threshold if threshold is not None else REFERENCE_MATCH_THRESHOLD
        emb = embedding / (np.linalg.norm(embedding) + 1e-10)

        best_name = None
        best_sim = -1.0

        for name, centroid in self._centroids.items():
            sim = float(np.dot(emb, centroid))
            if sim > best_sim:
                best_sim = sim
                best_name = name

        if best_sim >= thresh:
            return best_name, best_sim
        return None, best_sim

    def seed_labels(
        self,
        embeddings: np.ndarray,
        threshold: float = None,
    ) -> Tuple[np.ndarray, Dict[int, str]]:
        """
        Pre-assign embeddings to reference identities where similarity
        exceeds the threshold. Used to SEED clusters before DBSCAN runs.

        Returns:
            seed_labels: int array (N,), -1 = unassigned, 0..K-1 = reference person
            label_to_name: dict mapping label int → person name
        """
        n = len(embeddings)
        labels = np.full(n, -1, dtype=np.int32)
        label_to_name: Dict[int, str] = {}

        if not self._loaded or not self._centroids:
            return labels, label_to_name

        if len(embeddings) > 0 and embeddings.shape[1] != self.embedding_dim:
            logger.warning(
                f"Dimension mismatch in reference seeding: embeddings dim {embeddings.shape[1]} "
                f"!= reference dim {self.embedding_dim}. Skipping reference seeding."
            )
            return labels, label_to_name

        thresh = threshold if threshold is not None else REFERENCE_MATCH_THRESHOLD

        # Build centroid matrix
        name_list = list(self._centroids.keys())
        centroid_matrix = np.array(
            [self._centroids[n] for n in name_list], dtype=np.float32
        )

        # Assign label indices
        for i, name in enumerate(name_list):
            label_to_name[i] = name

        # Normalize embeddings
        norms = np.linalg.norm(embeddings, axis=1, keepdims=True)
        normed = embeddings / (norms + 1e-10)

        # Compute similarities: (N, K)
        sims = np.dot(normed, centroid_matrix.T)

        # For each embedding, assign to the best-matching reference if above threshold
        best_indices = np.argmax(sims, axis=1)
        best_sims = sims[np.arange(n), best_indices]

        assigned = 0
        for i in range(n):
            if best_sims[i] >= thresh:
                labels[i] = int(best_indices[i])
                assigned += 1

        logger.info(
            f"Reference seeding: {assigned}/{n} faces pre-assigned to "
            f"{len(name_list)} known identities (threshold={thresh:.2f})"
        )
        return labels, label_to_name


# Singleton
reference_face_service = ReferenceFaceService()
