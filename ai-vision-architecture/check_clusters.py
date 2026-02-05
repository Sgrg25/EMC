import sys
import os

# Add fastapi directory to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'fastapi'))

from database import execute_query

print("=" * 80)
print("DATABASE CLUSTER CHECK FOR EVENT 1")
print("=" * 80)

# Check total faces
result = execute_query(
    "SELECT COUNT(*) as count FROM faces f JOIN photos p ON f.photo_id = p.id WHERE p.event_id = 1"
)
total_faces = result[0]['count'] if result else 0
print(f"\n>> Total faces in database: {total_faces}")

# Check clustered faces
result = execute_query(
    "SELECT COUNT(*) as count FROM faces f JOIN photos p ON f.photo_id = p.id WHERE p.event_id = 1 AND f.person_cluster_id IS NOT NULL"
)
clustered_faces = result[0]['count'] if result else 0
print(f">> Faces with cluster assigned: {clustered_faces}")

# Check unclustered faces
unclustered = total_faces - clustered_faces
print(f">> Faces WITHOUT cluster (noise): {unclustered}")

# Check total clusters
result = execute_query(
    "SELECT COUNT(*) as count FROM people_clusters WHERE event_id = 1"
)
total_clusters = result[0]['count'] if result else 0
print(f">> Total clusters in database: {total_clusters}")

print("\n" + "=" * 80)
print("CLUSTER DISTRIBUTION (showing clusters with faces)")
print("=" * 80)

# Get cluster distribution
clusters = execute_query("""
    SELECT 
        pc.id,
        pc.cluster_name,
        COUNT(f.id) as face_count
    FROM people_clusters pc
    LEFT JOIN faces f ON pc.id = f.person_cluster_id
    WHERE pc.event_id = 1
    GROUP BY pc.id, pc.cluster_name
    HAVING face_count > 0
    ORDER BY face_count DESC
    LIMIT 30
""")

if clusters:
    print(f"\nShowing top {len(clusters)} clusters:\n")
    for i, cluster in enumerate(clusters, 1):
        cluster_name = cluster['cluster_name'] or f"Person {cluster['id']}"
        print(f"{i:3d}. Cluster ID {cluster['id']:3d} ({cluster_name:30s}): {cluster['face_count']:4d} faces")
    
    total_in_clusters = sum(c['face_count'] for c in clusters)
    print(f"\n{'Total faces in these clusters:':40s} {total_in_clusters:4d}")
else:
    print("\n[X] No clusters found with faces!")

# Check if there are clusters without faces
result = execute_query("""
    SELECT COUNT(*) as count
    FROM people_clusters pc
    LEFT JOIN faces f ON pc.id = f.person_cluster_id
    WHERE pc.event_id = 1
    GROUP BY pc.id
    HAVING COUNT(f.id) = 0
""")

empty_clusters = len(result) if result else 0
if empty_clusters > 0:
    print(f"\n[!] Warning: {empty_clusters} clusters have no faces assigned!")

print("\n" + "=" * 80)
print("ANALYSIS")
print("=" * 80)

if total_clusters == 0:
    print("\n[X] PROBLEM: No clusters in database!")
    print("   This means clustering either didn't run or didn't save results.")
elif clustered_faces == 0:
    print(f"\n[X] PROBLEM: {total_clusters} clusters exist but no faces are assigned to them!")
    print("   This means clustering ran but didn't assign faces to clusters.")
elif total_clusters == total_faces:
    print(f"\n[X] PROBLEM: {total_clusters} clusters for {total_faces} faces (1 face per cluster)!")
    print("   This means clustering didn't group any faces together.")
    print("   Every face is in its own cluster (no duplicates detected).")
elif total_clusters > 50 and total_faces > 100:
    ratio = total_faces / total_clusters
    print(f"\n[!] WARNING: High cluster count ({total_clusters} clusters for {total_faces} faces)")
    print(f"   Average {ratio:.1f} faces per cluster")
    print("   Clustering may be too conservative (not merging enough duplicates).")
else:
    ratio = total_faces / total_clusters if total_clusters > 0 else 0
    print(f"\n[OK] Clustering appears to be working")
    print(f"   {total_clusters} unique people identified from {total_faces} faces")
    print(f"   Average {ratio:.1f} faces per person")

print("\n" + "=" * 80)
