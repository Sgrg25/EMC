"""
Generate synthetic test photos for face clustering testing
This script creates synthetic images with colored squares representing faces
"""

import os
import sys
import random
import logging
import numpy as np
from PIL import Image, ImageDraw

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger("generate_samples")

# Base directory
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UPLOAD_DIR = os.path.join(BASE_DIR, "uploads", "event_1", "Upload_Batch1")

# Ensure directory exists
os.makedirs(UPLOAD_DIR, exist_ok=True)

def create_synthetic_image(width, height, num_faces=3, filename="synthetic.jpg"):
    """
    Create a synthetic image with colored squares representing faces
    
    Args:
        width: Image width
        height: Image height
        num_faces: Number of faces to generate
        filename: Output filename
        
    Returns:
        Path to the created image
    """
    # Create blank canvas with gray background
    img = Image.new('RGB', (width, height), color=(240, 240, 240))
    draw = ImageDraw.Draw(img)
    
    # Generate random faces (colored squares)
    face_size_range = (50, 150)
    
    # Create a list of 10 people that will appear across multiple images
    people = [
        {"id": 1, "color": (255, 0, 0)},      # Red
        {"id": 2, "color": (0, 255, 0)},      # Green
        {"id": 3, "color": (0, 0, 255)},      # Blue
        {"id": 4, "color": (255, 255, 0)},    # Yellow
        {"id": 5, "color": (255, 0, 255)},    # Magenta
        {"id": 6, "color": (0, 255, 255)},    # Cyan
        {"id": 7, "color": (255, 128, 0)},    # Orange
        {"id": 8, "color": (128, 0, 255)},    # Purple
        {"id": 9, "color": (0, 128, 0)},      # Dark Green
        {"id": 10, "color": (128, 64, 0)},    # Brown
    ]
    
    # Randomly select num_faces people from the list
    selected_people = random.sample(people, min(num_faces, len(people)))
    
    # Add "faces" (colored squares)
    for person in selected_people:
        face_size = random.randint(*face_size_range)
        x = random.randint(0, width - face_size)
        y = random.randint(0, height - face_size)
        
        # Draw face (square with some padding inside for "features")
        draw.rectangle([x, y, x + face_size, y + face_size], fill=person["color"])
        
        # Draw inner rectangle as "features"
        inner_padding = face_size // 5
        draw.rectangle(
            [x + inner_padding, y + inner_padding, 
             x + face_size - inner_padding, y + face_size - inner_padding], 
            fill=(255, 255, 255)
        )
        
        # Draw "eyes" as two small rectangles
        eye_size = face_size // 10
        eye_y = y + face_size // 3
        # Left eye
        draw.rectangle(
            [x + face_size // 4 - eye_size // 2, eye_y - eye_size // 2,
             x + face_size // 4 + eye_size // 2, eye_y + eye_size // 2],
            fill=(0, 0, 0)
        )
        # Right eye
        draw.rectangle(
            [x + 3 * face_size // 4 - eye_size // 2, eye_y - eye_size // 2,
             x + 3 * face_size // 4 + eye_size // 2, eye_y + eye_size // 2],
            fill=(0, 0, 0)
        )
        
        # Draw "mouth" as a rectangle
        mouth_width = face_size // 3
        mouth_height = face_size // 15
        mouth_x = x + face_size // 2 - mouth_width // 2
        mouth_y = y + 2 * face_size // 3
        draw.rectangle(
            [mouth_x, mouth_y, mouth_x + mouth_width, mouth_y + mouth_height],
            fill=(0, 0, 0)
        )
    
    # Save the image
    output_path = os.path.join(UPLOAD_DIR, filename)
    img.save(output_path, quality=95)
    logger.info(f"Created synthetic image: {filename} ({width}x{height}) with {num_faces} faces")
    
    return output_path

def generate_samples(num_images=10):
    """
    Generate synthetic sample images
    
    Args:
        num_images: Number of images to generate
        
    Returns:
        List of paths to created images
    """
    logger.info(f"Generating {num_images} synthetic images in {UPLOAD_DIR}")
    
    image_paths = []
    
    # Common sizes for the synthetic images
    image_sizes = [
        (800, 600),   # Standard
        (1024, 768),  # Standard
        (1280, 720),  # HD
        (1920, 1080), # Full HD (scaled down)
    ]
    
    # Event types to simulate different contexts
    event_types = ["conference", "meeting", "party", "seminar", "workshop"]
    
    for i in range(1, num_images + 1):
        # Randomize image properties
        width, height = random.choice(image_sizes)
        event_type = random.choice(event_types)
        
        # Randomize number of faces (1-6)
        num_faces = random.randint(1, 6)
        
        # Generate filename
        filename = f"{event_type}_{i:02d}.jpg"
        
        # Create the image
        image_path = create_synthetic_image(width, height, num_faces, filename)
        image_paths.append(image_path)
    
    logger.info(f"Generated {len(image_paths)} synthetic images")
    return image_paths

if __name__ == "__main__":
    try:
        num_images = 10
        if len(sys.argv) > 1:
            try:
                num_images = int(sys.argv[1])
            except ValueError:
                pass
        
        image_paths = generate_samples(num_images)
        print(f"\nGenerated {len(image_paths)} synthetic images in: {UPLOAD_DIR}")
    except Exception as e:
        logger.error(f"Unexpected error: {e}", exc_info=True)
        sys.exit(1)