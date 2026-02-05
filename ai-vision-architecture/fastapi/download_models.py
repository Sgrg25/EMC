"""
Download and save pre-trained face recognition models
This script downloads MTCNN and InceptionResnetV1 models for face detection and recognition
and creates placeholder SVM model and label encoder files.
"""

import torch
import os
import pickle
import numpy as np
from facenet_pytorch import MTCNN, InceptionResnetV1
from sklearn.svm import SVC
from sklearn.preprocessing import LabelEncoder
import logging

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger("download_models")

# Base directory - one level up from this file
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODELS_DIR = os.path.join(BASE_DIR, "models")

def ensure_dir_exists(path):
    """Make sure the directory exists, create if it doesn't"""
    os.makedirs(path, exist_ok=True)
    return path

def download_models():
    """Download and save face recognition models"""
    # Make sure models directory exists
    ensure_dir_exists(MODELS_DIR)
    
    logger.info("Downloading MTCNN model...")
    device = torch.device('cuda:0' if torch.cuda.is_available() else 'cpu')
    logger.info(f"Using device: {device}")
    
    # Download MTCNN model for face detection
    mtcnn = MTCNN(
        image_size=160,
        margin=20,
        min_face_size=20,
        thresholds=[0.6, 0.7, 0.7],
        factor=0.709,
        post_process=True,
        device=device
    )

    # Save the model state dictionary
    torch.save(mtcnn.state_dict(), os.path.join(MODELS_DIR, "mtcnn_model.pt"))
    logger.info(f"MTCNN model saved to {os.path.join(MODELS_DIR, 'mtcnn_model.pt')}")
    
    # Download InceptionResnetV1 model for face embeddings
    logger.info("Downloading InceptionResnetV1 (VGGFace2) model...")
    resnet = InceptionResnetV1(pretrained="vggface2").eval().to(device)
    
    # Save the model state dictionary
    torch.save(resnet.state_dict(), os.path.join(MODELS_DIR, "resnet_model.pt"))
    logger.info(f"InceptionResnetV1 model saved to {os.path.join(MODELS_DIR, 'resnet_model.pt')}")
    
    # Create placeholder SVM model
    logger.info("Creating placeholder SVM model...")
    
    # Create simple synthetic data for placeholder SVM
    X = np.random.rand(10, 512)  # 10 samples of 512-dim embeddings
    y = np.array([0, 0, 1, 1, 2, 2, 3, 3, 4, 4])  # 5 identities with 2 samples each
    
    # Train a simple SVM model
    svm = SVC(C=1, kernel='linear', probability=True)
    svm.fit(X, y)
    
    # Save the model
    with open(os.path.join(MODELS_DIR, 'face_recognition_model.pkl'), 'wb') as f:
        pickle.dump(svm, f)
    logger.info(f"Placeholder SVM model saved to {os.path.join(MODELS_DIR, 'face_recognition_model.pkl')}")
    
    # Create placeholder LabelEncoder
    logger.info("Creating placeholder LabelEncoder...")
    le = LabelEncoder()
    le.fit(['person1', 'person2', 'person3', 'person4', 'person5'])
    
    # Save the encoder
    with open(os.path.join(MODELS_DIR, 'label_encoder.pkl'), 'wb') as f:
        pickle.dump(le, f)
    logger.info(f"Placeholder LabelEncoder saved to {os.path.join(MODELS_DIR, 'label_encoder.pkl')}")
    
    # Create a symlink or copy to the fastapi directory for compatibility
    try:
        # Create symlinks in the fastapi directory
        for filename in ['face_recognition_model.pkl', 'label_encoder.pkl']:
            source = os.path.join(MODELS_DIR, filename)
            target = os.path.join(os.path.dirname(os.path.abspath(__file__)), filename)
            
            # If running on Windows, copy the files instead of creating symlinks
            if os.name == 'nt':  # Windows
                import shutil
                shutil.copy2(source, target)
                logger.info(f"Copied {filename} to FastAPI directory")
            else:  # Unix-like systems
                if os.path.exists(target):
                    os.remove(target)
                os.symlink(source, target)
                logger.info(f"Created symlink for {filename} in FastAPI directory")
    except Exception as e:
        logger.warning(f"Failed to create symlinks/copies in FastAPI directory: {e}")
        logger.warning("You may need to manually copy the model files to the FastAPI directory")
    
    logger.info("All models downloaded and saved successfully!")
    return True

if __name__ == "__main__":
    try:
        download_models()
        print("\n✓ Models downloaded and saved successfully!")
    except Exception as e:
        logger.error(f"Error downloading models: {e}", exc_info=True)
        print(f"\n✗ Error downloading models: {e}")