import numpy as np
import random
import logging
from dataclasses import dataclass
from typing import Dict, List, Tuple

logger = logging.getLogger("clustering_service")


@dataclass
class ClusteringConfig:
    """Centralized clustering parameters for consistent behavior."""
    knn_k: int = 30
    cw_iterations: int = 25
    edge_similarity_threshold: float = 0.45
    merge_similarity_threshold: float = 0.72
    pre_cluster_threshold: float = 0.90  # Bug #30: pre-filter threshold for noise rejection
    min_cluster_size: int = 2
    seed: int = 42


class ClusteringService:
    @staticmethod
    def normalize_embeddings(embeddings: np.ndarray) -> np.ndarray:
        if embeddings.size == 0:
            return embeddings
        norms = np.linalg.norm(embeddings, axis=1, keepdims=True)
        return embeddings / (norms + 1e-10)

    @staticmethod
    def build_knn_graph(
        normalized_embeddings: np.ndarray,
        k: int,
        edge_similarity_threshold: float,
    ) -> List[List[Tuple[int, float]]]:
        n = len(normalized_embeddings)
        neighbors: List[List[Tuple[int, float]]] = [[] for _ in range(n)]
        if n <= 1:
            return neighbors

        # Bug #28 fix: Adaptive knn_k — clamp to dataset size so small datasets
        # don't create fully-connected graphs that collapse into one cluster.
        effective_k = min(k, n - 1)
        if effective_k != k:
            logger.info(f"knn_k clamped from {k} to {effective_k} (dataset has {n} points)")

        similarity_matrix = np.dot(normalized_embeddings, normalized_embeddings.T)
        np.fill_diagonal(similarity_matrix, -1.0)

        for i in range(n):
            candidate_indices = np.argpartition(-similarity_matrix[i], effective_k - 1)[:effective_k]
            for j in candidate_indices:
                sim = float(similarity_matrix[i, j])
                if sim >= edge_similarity_threshold:
                    neighbors[i].append((int(j), sim))

        # Log graph connectivity stats
        avg_neighbors = np.mean([len(nb) for nb in neighbors]) if n > 0 else 0
        isolated = sum(1 for nb in neighbors if len(nb) == 0)
        logger.info(f"KNN graph: {n} nodes, avg neighbors={avg_neighbors:.1f}, isolated={isolated}")

        return neighbors

    @staticmethod
    def chinese_whispers_sparse(
        neighbors: List[List[Tuple[int, float]]],
        iterations: int,
        seed: int,
    ) -> np.ndarray:
        """Chinese Whispers graph clustering with convergence logging."""
        n = len(neighbors)
        if n == 0:
            return np.array([], dtype=np.int32)
        if n == 1:
            return np.array([0], dtype=np.int32)

        labels = np.arange(n, dtype=np.int32)
        rng = random.Random(seed)
        converged = False

        # Bug #28 fix: Add convergence logging and tracking
        for iteration in range(1, iterations + 1):
            order = list(range(n))
            rng.shuffle(order)
            changes = 0

            for node in order:
                if not neighbors[node]:
                    continue

                label_weights: Dict[int, float] = {}
                for neighbor, weight in neighbors[node]:
                    lbl = int(labels[neighbor])
                    label_weights[lbl] = label_weights.get(lbl, 0.0) + float(weight)

                if not label_weights:
                    continue

                max_weight = max(label_weights.values())
                best_labels = [lbl for lbl, w in label_weights.items() if abs(w - max_weight) < 1e-9]
                best_label = int(rng.choice(best_labels))

                if labels[node] != best_label:
                    labels[node] = best_label
                    changes += 1

            change_rate = changes / max(n, 1)
            num_clusters = len(np.unique(labels))
            logger.info(
                f"CW iteration {iteration}/{iterations}: "
                f"changes={changes} ({change_rate:.3f}), clusters={num_clusters}"
            )

            if changes == 0:
                logger.info(f"Chinese Whispers converged at iteration {iteration} (zero changes)")
                converged = True
                break
            elif change_rate < 0.005:
                logger.info(
                    f"Chinese Whispers near-converged at iteration {iteration} "
                    f"(change rate {change_rate:.4f} < 0.005)"
                )
                converged = True
                break

        if not converged:
            logger.warning(
                f"Chinese Whispers did NOT converge after {iterations} iterations. "
                f"Last change rate: {change_rate:.4f}. "
                f"Results may be unstable — consider increasing cw_iterations or "
                f"adjusting edge_similarity_threshold."
            )

        unique = np.unique(labels)
        remap = {old: new for new, old in enumerate(unique)}
        return np.array([remap[int(l)] for l in labels], dtype=np.int32)

    @staticmethod
    def compute_centroids(normalized_embeddings: np.ndarray, labels: np.ndarray) -> Dict[int, np.ndarray]:
        centroids: Dict[int, np.ndarray] = {}
        for label in np.unique(labels):
            cluster_embeddings = normalized_embeddings[labels == label]
            centroid = np.mean(cluster_embeddings, axis=0)
            centroid = centroid / (np.linalg.norm(centroid) + 1e-10)
            centroids[int(label)] = centroid
        return centroids

    @staticmethod
    def merge_oversplit(
        normalized_embeddings: np.ndarray,
        labels: np.ndarray,
        threshold: float,
        min_cluster_size: int,
    ) -> np.ndarray:
        if len(labels) == 0:
            return labels

        unique_labels = np.unique(labels)
        centroids = ClusteringService.compute_centroids(normalized_embeddings, labels)
        counts = {int(label): int(np.sum(labels == label)) for label in unique_labels}
        parent = {int(label): int(label) for label in unique_labels}

        def find(x: int) -> int:
            while parent[x] != x:
                parent[x] = parent[parent[x]]
                x = parent[x]
            return x

        def union(a: int, b: int) -> None:
            root_a = find(a)
            root_b = find(b)
            if root_a != root_b:
                parent[root_b] = root_a

        label_list = [int(v) for v in unique_labels]
        for i, label_i in enumerate(label_list):
            for j in range(i + 1, len(label_list)):
                label_j = label_list[j]
                similarity = float(np.dot(centroids[label_i], centroids[label_j]))
                if similarity >= threshold and (
                    counts[label_i] < min_cluster_size or counts[label_j] < min_cluster_size
                ):
                    union(label_i, label_j)

        merged_labels = labels.copy()
        for label in label_list:
            merged_labels[labels == label] = find(label)

        unique = np.unique(merged_labels)
        remap = {old: new for new, old in enumerate(unique)}
        return np.array([remap[int(l)] for l in merged_labels], dtype=np.int32)

    @staticmethod
    def cluster_embeddings(
        embeddings: np.ndarray,
        config: ClusteringConfig,
    ) -> Tuple[np.ndarray, Dict[int, np.ndarray]]:
        n = len(embeddings)
        if n == 0:
            return np.array([], dtype=np.int32), {}

        normalized_embeddings = ClusteringService.normalize_embeddings(embeddings.astype(np.float32))
        if n == 1:
            return np.array([0], dtype=np.int32), {0: normalized_embeddings[0]}

        # Bug #30 fix: Pre-filter isolated faces using pre_cluster_threshold.
        # Faces whose max similarity to any other face is below this threshold
        # are noise — assign them to singleton clusters to avoid polluting good clusters.
        similarity_matrix = np.dot(normalized_embeddings, normalized_embeddings.T)
        np.fill_diagonal(similarity_matrix, -1.0)
        max_similarities = similarity_matrix.max(axis=1)

        connected_mask = max_similarities >= config.pre_cluster_threshold
        connected_indices = np.where(connected_mask)[0]
        isolated_indices = np.where(~connected_mask)[0]

        if len(isolated_indices) > 0:
            logger.info(
                f"Pre-filter: {len(isolated_indices)}/{n} faces have no neighbor above "
                f"pre_cluster_threshold={config.pre_cluster_threshold:.2f}, assigned to singletons"
            )

        # If no connected faces, every face is its own cluster
        if len(connected_indices) == 0:
            labels = np.arange(n, dtype=np.int32)
            centroids = ClusteringService.compute_centroids(normalized_embeddings, labels)
            return labels, centroids

        # Run main clustering only on connected faces
        connected_embeddings = normalized_embeddings[connected_indices]

        neighbors = ClusteringService.build_knn_graph(
            normalized_embeddings=connected_embeddings,
            k=config.knn_k,
            edge_similarity_threshold=config.edge_similarity_threshold,
        )

        connected_labels = ClusteringService.chinese_whispers_sparse(
            neighbors=neighbors,
            iterations=config.cw_iterations,
            seed=config.seed,
        )

        connected_labels = ClusteringService.merge_oversplit(
            normalized_embeddings=connected_embeddings,
            labels=connected_labels,
            threshold=config.merge_similarity_threshold,
            min_cluster_size=config.min_cluster_size,
        )

        # Reassemble full label array: connected labels + singleton labels for isolated
        max_connected_label = int(connected_labels.max()) + 1 if len(connected_labels) > 0 else 0
        labels = np.zeros(n, dtype=np.int32)
        for i, orig_idx in enumerate(connected_indices):
            labels[orig_idx] = connected_labels[i]
        for i, orig_idx in enumerate(isolated_indices):
            labels[orig_idx] = max_connected_label + i

        centroids = ClusteringService.compute_centroids(normalized_embeddings, labels)
        return labels, centroids

# Singleton instance
clustering_service = ClusteringService()
