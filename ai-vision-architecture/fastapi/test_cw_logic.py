
import numpy as np
import random
import logging

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def chinese_whispers_clustering(similarity_matrix, threshold=0.55, iterations=30):
    n = len(similarity_matrix)
    if n == 0: return np.array([])
    if n == 1: return np.array([0])
        
    labels = np.arange(n)
    
    # Vectorized adjacency list construction
    rows, cols = np.where(similarity_matrix > threshold)
    mask = rows != cols
    rows = rows[mask]
    cols = cols[mask]
    
    neighbors = [[] for _ in range(n)]
    for i, j in zip(rows, cols):
        neighbors[i].append((j, similarity_matrix[i, j]))
    
    for iteration in range(iterations):
        order = np.random.permutation(n)
        changes = 0
        for node in order:
            if not neighbors[node]: continue
            label_weights = {}
            for neighbor, weight in neighbors[node]:
                lbl = labels[neighbor]
                label_weights[lbl] = label_weights.get(lbl, 0) + weight
            if not label_weights: continue
            
            max_w = -1
            best_labels = []
            for lbl, w in label_weights.items():
                if w > max_w:
                    max_w = w
                    best_labels = [lbl]
                elif abs(w - max_w) < 1e-9:
                    best_labels.append(lbl)
            
            best_label = random.choice(best_labels) if len(best_labels) > 1 else best_labels[0]
            if labels[node] != best_label:
                labels[node] = best_label
                changes += 1
        if changes == 0:
            break
            
    unique = np.unique(labels)
    remap = {old: new for new, old in enumerate(unique)}
    labels = np.array([remap[l] for l in labels])
    return labels

def test_cw():
    # TEST 1: Two clear clusters
    # 0, 1, 2 are similar
    # 3, 4 are similar
    sim = np.zeros((5, 5))
    # Cluster 1
    sim[0,1] = sim[1,0] = 0.9
    sim[0,2] = sim[2,0] = 0.8
    sim[1,2] = sim[2,1] = 0.85
    # Cluster 2
    sim[3,4] = sim[4,3] = 0.95
    
    labels = chinese_whispers_clustering(sim, threshold=0.5, iterations=10)
    print(f"Test 1 Labels: {labels}")
    assert labels[0] == labels[1] == labels[2]
    assert labels[3] == labels[4]
    assert labels[0] != labels[3]
    print("Test 1 Passed!")

    # TEST 2: Tie-breaking
    # 0 connected to 1 (weight 0.5) and 2 (weight 0.5)
    # 1 has label A, 2 has label B
    # 0 should pick one
    sim2 = np.zeros((3, 3))
    sim2[0,1] = sim2[1,0] = 0.6
    sim2[0,2] = sim2[2,0] = 0.6
    # No connection between 1 and 2
    # This is a bit tricky to force a tie in one step because node 1 and 2 start with own labels.
    # In iteration 0:
    # If order is [1, 2, 0]:
    # 1 sees 0 (weight 0.6) -> label 0
    # 2 sees 0 (weight 0.6) -> label 0
    # 0 sees 1 (weight 0.6) and 2 (weight 0.6) -> label 0 (since they both have label 0 now)
    
    labels2 = chinese_whispers_clustering(sim2, threshold=0.5, iterations=10)
    print(f"Test 2 Labels: {labels2}")
    assert len(np.unique(labels2)) == 1
    print("Test 2 Passed!")

if __name__ == "__main__":
    test_cw()
