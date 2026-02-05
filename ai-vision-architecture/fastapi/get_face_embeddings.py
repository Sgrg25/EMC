import os
import sys
import cv2
import faiss
import json
import numpy as np
from tqdm import tqdm
from insightface.app import FaceAnalysis

# Fix unicode encoding for Windows console
if sys.platform == 'win32':
    sys.stdout.reconfigure(encoding='utf-8')
    sys.stderr.reconfigure(encoding='utf-8')

# ==========================================================
# CONFIG — change only if you know why
# ==========================================================
# Get project root directory (parent of fastapi/)
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EMBEDDINGS_DIR = os.path.join(BASE_DIR, "embeddings")

# Create embeddings directory if it doesn't exist
os.makedirs(EMBEDDINGS_DIR, exist_ok=True)

FAISS_INDEX_PATH = os.path.join(EMBEDDINGS_DIR, "faces.index")     # Vector DB file
METADATA_PATH = os.path.join(EMBEDDINGS_DIR, "faces_metadata.json")
EMBEDDING_DIM = 512                  # InsightFace ArcFace dimension
USE_GPU = True                       # False => CPU

# ==========================================================

def init_face_model():
    """
    Initialize InsightFace model
    Downloads buffalo_l model if not present
    """
    print("Initializing InsightFace model...")
    ctx_id = 0 if USE_GPU else -1
    
    try:
        app = FaceAnalysis(name="buffalo_l")
        app.prepare(ctx_id=ctx_id, det_size=(640, 640))
        print("Model loaded successfully")
        return app
    except AssertionError as e:
        print("\nModel not found. Downloading buffalo_l model...")
        print("This is a one-time download (~500MB)")
        
        # Try to download by creating the app with different settings
        try:
            # Set the root directory for models
            model_root = os.path.expanduser("~/.insightface")
            os.makedirs(model_root, exist_ok=True)
            
            app = FaceAnalysis(name="buffalo_l", root=model_root)
            app.prepare(ctx_id=ctx_id, det_size=(640, 640))
            print("Model downloaded and loaded successfully")
            return app
        except Exception as download_error:
            print(f"Error downloading model: {download_error}")
            print("\nPlease manually download the model:")
            print("1. Run: python -c \"from insightface.app import FaceAnalysis; app = FaceAnalysis(name='buffalo_l'); app.prepare(ctx_id=-1)\"")
            raise


def load_images(folder):
    """
    Yield valid image paths from a folder
    """
    if not os.path.exists(folder):
        print(f"⚠️  Folder does not exist: {folder}")
        return
    
    for file in os.listdir(folder):
        if file.lower().endswith((".jpg", ".jpeg", ".png")):
            yield os.path.join(folder, file)

def process_folders(folder_paths, event_id=None):
    """
    Process multiple folders and generate embeddings
    
    Args:
        folder_paths: List of folder paths to process
        event_id: Optional event ID for organizing embeddings
    
    Returns:
        Dictionary with processing results
    """
    face_app = init_face_model()
    
    embeddings = []
    metadata = []
    photos_with_faces = set()  # Track unique photos containing faces
    total_photos = 0
    
    print(f"🔍 Processing {len(folder_paths)} folder(s) and extracting face embeddings...\n")
    
    for folder_path in folder_paths:
        print(f"\n📁 Processing folder: {folder_path}")
        
        image_paths = list(load_images(folder_path))
        if not image_paths:
            print(f"⚠️  No images found in: {folder_path}")
            continue
        
        for img_path in tqdm(image_paths, desc=f"  {os.path.basename(folder_path)}"):
            total_photos += 1
            
            try:
                image = cv2.imread(img_path)
                if image is None:
                    print(f"⚠️  Skipping {os.path.basename(img_path)} (failed to load)")
                    continue
                
                faces = face_app.get(image)
                
                if faces:
                    photos_with_faces.add(os.path.basename(img_path))
                
                for face in faces:
                    embeddings.append(face.embedding)
                    metadata.append({
                        "image_name": os.path.basename(img_path),
                        "folder": os.path.basename(folder_path),
                        "full_path": img_path,
                        "bbox": face.bbox.tolist(),
                        "confidence": float(face.det_score),
                        "event_id": event_id
                    })
            
            except Exception as e:
                print(f"⚠️  Error processing {os.path.basename(img_path)}: {e}")
                continue
    
    if not embeddings:
        raise RuntimeError("No faces found. Check your images.")
    
    embeddings = np.asarray(embeddings, dtype="float32")
    
    # Normalize embeddings (recommended for cosine similarity)
    faiss.normalize_L2(embeddings)
    
    print(f"\n📦 Found {len(embeddings)} faces in {len(photos_with_faces)} photos (out of {total_photos} total)")
    
    # ----------------------------------------------------------
    # FAISS VECTOR DATABASE
    # ----------------------------------------------------------
    # Append event_id to index name if provided
    if event_id:
        index_path = os.path.join(EMBEDDINGS_DIR, f"faces_event_{event_id}.index")
        metadata_path = os.path.join(EMBEDDINGS_DIR, f"faces_metadata_event_{event_id}.json")
    else:
        index_path = FAISS_INDEX_PATH
        metadata_path = METADATA_PATH
    
    index = faiss.IndexFlatIP(EMBEDDING_DIM)  # Inner Product = Cosine (after norm)
    index.add(embeddings)
    
    faiss.write_index(index, index_path)
    
    with open(metadata_path, "w") as f:
        json.dump(metadata, f, indent=2)
    
    print("\n✅ Vector DB created successfully")
    print(f"   → FAISS index   : {index_path}")
    print(f"   → Metadata file: {metadata_path}")
    print(f"   → Total faces   : {len(embeddings)}")
    print(f"   → Photos        : {len(photos_with_faces)}/{total_photos}")
    print("\n🚀 Faces are now searchable at vector speed")
    
    return {
        "success": True,
        "total_faces": len(embeddings),
        "total_photos": total_photos,
        "photos_with_faces": len(photos_with_faces),
        "index_path": index_path,
        "metadata_path": metadata_path
    }

def main():
    """
    Main entry point - supports command line arguments
    Usage:
        python get_face_embeddings.py folder1 folder2 folder3 --event_id 1
    """
    import argparse
    
    parser = argparse.ArgumentParser(description="Extract face embeddings from image folders")
    parser.add_argument("folders", nargs="+", help="Folder paths containing images")
    parser.add_argument("--event_id", type=int, help="Event ID for organizing embeddings")
    
    args = parser.parse_args()
    
    try:
        result = process_folders(args.folders, args.event_id)
        print(f"\n✅ Processing complete!")
        print(json.dumps(result, indent=2))
    except Exception as e:
        print(f"\n❌ Error: {e}")
        sys.exit(1)

if __name__ == "__main__":
    main()