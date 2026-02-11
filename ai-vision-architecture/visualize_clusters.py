#!/usr/bin/env python
"""
Visualize Face Clustering Results

This script visualizes the results of face clustering by:
1. Loading face embeddings from a directory
2. Applying Bisecting K-Means clustering with different K values
3. Visualizing the clusters using t-SNE dimensionality reduction
4. Saving visualizations to PNG files
"""

import os
import sys
import numpy as np
import matplotlib.pyplot as plt
from matplotlib.colors import ListedColormap
import matplotlib.cm as cm
from sklearn.cluster import BisectingKMeans
from sklearn.manifold import TSNE
from sklearn.metrics import silhouette_score
from sklearn.preprocessing import normalize
import logging
import argparse
from PIL import Image, ImageDraw
import glob
import random

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger("visualize_clusters")

def load_embeddings_from_directory(embedding_dir):
    """
    Load all face embeddings from .npy files in a directory
    
    Args:
        embedding_dir: Directory containing embedding files
        
    Returns:
        List of embeddings and corresponding file paths
    """
    embeddings = []
    filepaths = []
    
    # Find all .npy files
    embedding_files = glob.glob(os.path.join(embedding_dir, "*.npy"))
    
    if not embedding_files:
        logger.error(f"No embedding files found in {embedding_dir}")
        return [], []
    
    logger.info(f"Found {len(embedding_files)} embedding files in {embedding_dir}")
    
    # Load each embedding
    for file_path in embedding_files:
        try:
            embedding = np.load(file_path)
            embeddings.append(embedding)
            filepaths.append(file_path)
        except Exception as e:
            logger.warning(f"Error loading {file_path}: {e}")
    
    return np.array(embeddings), filepaths

def test_clustering_parameters(embeddings, k_values=None):
    """
    Test different Bisecting K-Means K values and return results
    
    Args:
        embeddings: Array of face embeddings
        k_values: List of K values to try
        
    Returns:
        Dictionary of clustering results for each K value
    """
    if k_values is None:
        max_k = min(len(embeddings) // 2, 30)
        k_values = list(range(2, max(3, max_k + 1)))
    
    # Normalize embeddings for cosine similarity
    embeddings_normalized = normalize(embeddings, norm='l2')
    
    # Compute cosine distance matrix for silhouette scoring
    similarity_matrix = np.dot(embeddings_normalized, embeddings_normalized.T)
    distance_matrix = 1 - similarity_matrix
    np.fill_diagonal(distance_matrix, 0)
    
    results = {}
    
    for k in k_values:
        if k >= len(embeddings):
            break
        try:
            bkm = BisectingKMeans(
                n_clusters=k,
                bisecting_strategy='largest_cluster',
                random_state=42,
                n_init=3
            )
            labels = bkm.fit_predict(embeddings_normalized)
            
            # Get unique clusters
            unique_clusters = set(labels)
            num_clusters = len(unique_clusters)
            
            # Compute silhouette score
            sil_score = silhouette_score(distance_matrix, labels, metric='precomputed')
            
            # Store results
            key = f"K={k}"
            results[key] = {
                "k": k,
                "labels": labels,
                "num_clusters": num_clusters,
                "silhouette": sil_score
            }
            
            logger.info(f"K={k}: {num_clusters} clusters, silhouette={sil_score:.4f}")
        except Exception as e:
            logger.warning(f"K={k}: failed - {e}")
    
    return results

def visualize_clusters(embeddings, results, output_dir):
    """
    Visualize clustering results using t-SNE dimensionality reduction
    
    Args:
        embeddings: Array of face embeddings
        results: Dictionary of clustering results
        output_dir: Directory to save visualizations
    """
    # Create output directory if it doesn't exist
    os.makedirs(output_dir, exist_ok=True)
    
    # Normalize for t-SNE
    embeddings_normalized = normalize(embeddings, norm='l2')
    
    # Apply t-SNE for visualization
    logger.info("Applying t-SNE dimensionality reduction...")
    tsne = TSNE(n_components=2, random_state=42)
    embeddings_2d = tsne.fit_transform(embeddings_normalized)
    
    # Create a figure for each K value
    for key, result in results.items():
        logger.info(f"Creating visualization for {key}")
        
        labels = result["labels"]
        unique_labels = np.unique(labels)
        num_labels = len(unique_labels)
        
        # Create color map
        cmap = plt.cm.get_cmap("tab20", max(num_labels, 20))
        colors = [cmap(i) for i in range(num_labels)]
        
        # Create plot
        plt.figure(figsize=(10, 8))
        sil_str = f", silhouette={result['silhouette']:.3f}" if 'silhouette' in result else ""
        plt.title(f"Face Clustering: {key}\n{result['num_clusters']} clusters{sil_str}")
        
        # Plot points
        for idx, label in enumerate(unique_labels):
            # Cluster points with colors
            plt.scatter(
                embeddings_2d[labels == label, 0],
                embeddings_2d[labels == label, 1],
                s=50, color=colors[idx % len(colors)], alpha=0.8,
                label=f"Cluster {label} ({np.sum(labels == label)})"
            )
        
        # Add legend (only show up to 20 labels to avoid overcrowding)
        if num_labels > 20:
            handles, labels_legend = plt.gca().get_legend_handles_labels()
            plt.legend(handles[:5], labels_legend[:5], loc='upper right')
        else:
            plt.legend(loc='upper right')
        
        # Save figure
        filename = f"clusters_{key.replace('=', '_')}.png"
        filepath = os.path.join(output_dir, filename)
        plt.tight_layout()
        plt.savefig(filepath, dpi=300)
        plt.close()
        
        logger.info(f"Saved visualization to {filepath}")

def main():
    # Parse command line arguments
    parser = argparse.ArgumentParser(description="Visualize face clustering results")
    parser.add_argument("--embedding-dir", "-e", help="Directory containing embedding files")
    parser.add_argument("--output-dir", "-o", default="cluster_visualizations",
                        help="Directory to save visualizations (default: cluster_visualizations)")
    args = parser.parse_args()
    
    # Set default embedding directory if not specified
    if not args.embedding_dir:
        # Try to find event_1 embeddings
        base_dir = os.path.dirname(os.path.abspath(__file__))
        event_dir = os.path.join(base_dir, "embeddings", "event_1")
        if os.path.exists(event_dir):
            args.embedding_dir = event_dir
            logger.info(f"Using default embedding directory: {event_dir}")
        else:
            logger.error("No embedding directory specified and default not found.")
            parser.print_help()
            sys.exit(1)
    
    # Load embeddings
    embeddings, filepaths = load_embeddings_from_directory(args.embedding_dir)
    
    if len(embeddings) == 0:
        logger.error("No embeddings loaded. Exiting.")
        sys.exit(1)
    
    logger.info(f"Loaded {len(embeddings)} embeddings of shape {embeddings[0].shape}")
    
    # Test clustering parameters
    results = test_clustering_parameters(embeddings)
    
    # Visualize results
    visualize_clusters(embeddings, results, args.output_dir)
    
    logger.info("Clustering visualization complete!")

if __name__ == "__main__":
    main()