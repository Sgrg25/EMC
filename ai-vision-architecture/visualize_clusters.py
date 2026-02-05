#!/usr/bin/env python
"""
Visualize Face Clustering Results

This script visualizes the results of face clustering by:
1. Loading face embeddings from a directory
2. Applying DBSCAN clustering with different parameters
3. Visualizing the clusters using t-SNE dimensionality reduction
4. Saving visualizations to PNG files
"""

import os
import sys
import numpy as np
import matplotlib.pyplot as plt
from matplotlib.colors import ListedColormap
import matplotlib.cm as cm
from sklearn.cluster import DBSCAN
from sklearn.manifold import TSNE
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

def test_clustering_parameters(embeddings, eps_values=None, min_samples_values=None):
    """
    Test different DBSCAN clustering parameters and return the best
    
    Args:
        embeddings: Array of face embeddings
        eps_values: List of eps values to try
        min_samples_values: List of min_samples values to try
        
    Returns:
        Dictionary of clustering results for each parameter combination
    """
    if eps_values is None:
        eps_values = [0.3, 0.4, 0.5, 0.6, 0.7, 0.8]
    
    if min_samples_values is None:
        min_samples_values = [2, 3, 5, 7]
    
    results = {}
    
    for eps in eps_values:
        for min_samples in min_samples_values:
            clustering = DBSCAN(eps=eps, min_samples=min_samples, metric='cosine')
            labels = clustering.fit_predict(embeddings)
            
            # Get unique clusters (excluding noise with label -1)
            unique_clusters = set(labels)
            num_clusters = len([c for c in unique_clusters if c != -1])
            num_noise = np.sum(labels == -1)
            noise_ratio = num_noise / len(labels)
            
            # Store results
            key = f"eps={eps}, min_samples={min_samples}"
            results[key] = {
                "eps": eps,
                "min_samples": min_samples,
                "labels": labels,
                "num_clusters": num_clusters,
                "num_noise": num_noise,
                "noise_ratio": noise_ratio
            }
            
            logger.info(f"Parameters {key}: {num_clusters} clusters, {num_noise}/{len(labels)} noise points ({noise_ratio:.2%})")
    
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
    
    # Apply t-SNE for visualization
    logger.info("Applying t-SNE dimensionality reduction...")
    tsne = TSNE(n_components=2, random_state=42)
    embeddings_2d = tsne.fit_transform(embeddings)
    
    # Create a figure for each parameter combination
    for key, result in results.items():
        logger.info(f"Creating visualization for {key}")
        
        labels = result["labels"]
        unique_labels = np.unique(labels)
        num_labels = len(unique_labels)
        
        # Create color map (excluding black, which is reserved for noise)
        cmap = plt.cm.get_cmap("tab20", max(num_labels, 20))
        colors = [cmap(i) for i in range(num_labels)]
        
        # Create plot
        plt.figure(figsize=(10, 8))
        plt.title(f"Face Clustering: {key}\n{result['num_clusters']} clusters, {result['noise_ratio']:.1%} noise")
        
        # Plot points
        for label in unique_labels:
            if label == -1:
                # Noise points in black
                plt.scatter(
                    embeddings_2d[labels == label, 0],
                    embeddings_2d[labels == label, 1],
                    s=30, color='black', alpha=0.5,
                    label=f"Noise ({np.sum(labels == label)})"
                )
            else:
                # Cluster points with colors
                plt.scatter(
                    embeddings_2d[labels == label, 0],
                    embeddings_2d[labels == label, 1],
                    s=50, color=colors[label % len(colors)], alpha=0.8,
                    label=f"Cluster {label} ({np.sum(labels == label)})"
                )
        
        # Add legend (only show up to 20 labels to avoid overcrowding)
        if num_labels > 20:
            handles, labels = plt.gca().get_legend_handles_labels()
            noise_handle = handles[0]
            noise_label = labels[0]
            plt.legend([noise_handle], [noise_label], loc='upper right')
        else:
            plt.legend(loc='upper right')
        
        # Save figure
        filename = f"clusters_{key.replace('.', '_').replace('=', '_').replace(', ', '_')}.png"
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