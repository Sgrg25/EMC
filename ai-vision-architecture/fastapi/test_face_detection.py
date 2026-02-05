"""
Test script for face detection functionality
This script tests the MTCNN face detector with a sample image
"""

import os
import sys
import torch
import logging
import argparse
from facenet_pytorch import MTCNN
from PIL import Image, ImageDraw
import numpy as np

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger("test_face_detection")

# Base directory - one level up from this file
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODELS_DIR = os.path.join(BASE_DIR, "models")
UPLOADS_DIR = os.path.join(BASE_DIR, "uploads")

def load_mtcnn():
    """Load the MTCNN model"""
    # Get device
    device = torch.device('cuda:0' if torch.cuda.is_available() else 'cpu')
    logger.info(f"Using device: {device}")
    
    # Try to load model from saved state dict
    model_path = os.path.join(MODELS_DIR, "mtcnn_model.pt")
    if os.path.exists(model_path):
        logger.info(f"Loading MTCNN from saved model: {model_path}")
        mtcnn = MTCNN(
            image_size=160,
            margin=20,
            device=device,
            post_process=True
        )
        mtcnn.load_state_dict(torch.load(model_path, map_location=device))
    else:
        # If saved model doesn't exist, download it
        logger.info("Saved model not found, downloading MTCNN...")
        mtcnn = MTCNN(
            image_size=160,
            margin=20,
            min_face_size=20,
            thresholds=[0.6, 0.7, 0.7],
            factor=0.709,
            post_process=True,
            device=device
        )
    
    return mtcnn

def detect_faces(image_path, output_dir=None, confidence=0.9):
    """
    Detect faces in an image and save the result
    
    Args:
        image_path: Path to the image file
        output_dir: Directory to save the output image (default: same as input)
        confidence: Confidence threshold for face detection (default: 0.9)
        
    Returns:
        Number of faces detected
    """
    if not os.path.exists(image_path):
        logger.error(f"Image not found: {image_path}")
        return 0
    
    # Load MTCNN
    mtcnn = load_mtcnn()
    
    # Load image
    try:
        img = Image.open(image_path)
        logger.info(f"Loaded image: {image_path} ({img.width}x{img.height})")
    except Exception as e:
        logger.error(f"Error loading image: {e}")
        return 0
    
    # Detect faces
    try:
        boxes, probs = mtcnn.detect(img)
        logger.info(f"Detection complete. Found {0 if boxes is None else len(boxes)} potential faces.")
    except Exception as e:
        logger.error(f"Error detecting faces: {e}")
        return 0
    
    if boxes is None:
        logger.info("No faces detected")
        return 0
    
    # Draw bounding boxes on a copy of the image
    result_img = img.copy()
    draw = ImageDraw.Draw(result_img)
    
    face_count = 0
    for i, (box, prob) in enumerate(zip(boxes, probs)):
        if prob < confidence:
            continue
        
        face_count += 1
        x1, y1, x2, y2 = [int(b) for b in box]
        
        # Draw rectangle
        draw.rectangle((x1, y1, x2, y2), outline=(255, 0, 0), width=3)
        
        # Draw confidence score
        draw.text((x1, y1 - 10), f"{prob:.2f}", fill=(255, 0, 0))
    
    # Determine output path
    if output_dir is None:
        output_dir = os.path.dirname(image_path)
    
    os.makedirs(output_dir, exist_ok=True)
    
    filename = os.path.basename(image_path)
    name, ext = os.path.splitext(filename)
    output_path = os.path.join(output_dir, f"{name}_faces{ext}")
    
    # Save result
    result_img.save(output_path)
    logger.info(f"Detected {face_count} faces with confidence >= {confidence}")
    logger.info(f"Result saved to: {output_path}")
    
    return face_count

def main():
    parser = argparse.ArgumentParser(description="Test face detection on images")
    parser.add_argument("--image", "-i", help="Path to input image file")
    parser.add_argument("--dir", "-d", help="Path to directory of images")
    parser.add_argument("--output", "-o", help="Output directory for results")
    parser.add_argument("--confidence", "-c", type=float, default=0.9,
                       help="Confidence threshold (0-1, default: 0.9)")
    args = parser.parse_args()
    
    if not args.image and not args.dir:
        # Look for sample images
        sample_dir = os.path.join(UPLOADS_DIR, "event_1", "Upload_Batch1")
        if os.path.exists(sample_dir) and any(f.lower().endswith(('.jpg', '.jpeg', '.png')) for f in os.listdir(sample_dir)):
            args.dir = sample_dir
            print(f"No image specified, using sample images from: {sample_dir}")
        else:
            parser.error("Either --image or --dir is required")
    
    # Process a single image
    if args.image:
        detect_faces(args.image, args.output, args.confidence)
        return
    
    # Process a directory of images
    if args.dir:
        image_count = 0
        face_count = 0
        for filename in os.listdir(args.dir):
            if filename.lower().endswith(('.jpg', '.jpeg', '.png', '.gif')):
                image_path = os.path.join(args.dir, filename)
                try:
                    image_count += 1
                    faces = detect_faces(image_path, args.output, args.confidence)
                    face_count += faces
                except Exception as e:
                    logger.error(f"Error processing {filename}: {e}")
        
        print(f"\nProcessed {image_count} images, detected {face_count} faces")

if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        logger.error(f"Unexpected error: {e}", exc_info=True)
        print(f"Error: {e}")
        sys.exit(1)