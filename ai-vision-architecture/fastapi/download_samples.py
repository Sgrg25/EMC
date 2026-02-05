"""
Download sample images for face clustering testing
This script downloads public domain sample images with faces for testing
"""

import os
import sys
import logging
import requests
from PIL import Image
from io import BytesIO

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger("download_samples")

# Base directory
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UPLOAD_DIR = os.path.join(BASE_DIR, "uploads", "event_1", "Upload_Batch1")

# Ensure directory exists
os.makedirs(UPLOAD_DIR, exist_ok=True)

# List of sample images to download (public domain or creative commons licensed)
SAMPLE_IMAGES = [
    # Group photos with multiple faces
    {
        "url": "https://upload.wikimedia.org/wikipedia/commons/6/68/052_WORKERS_NEAR_THE_CITY_OF_CAIRO_OCT_1975.jpg",
        "filename": "group_photo_1.jpg",
        "description": "Group of workers (public domain)"
    },
    {
        "url": "https://upload.wikimedia.org/wikipedia/commons/4/47/StateLibQld_1_100348.jpg",
        "filename": "group_photo_2.jpg",
        "description": "Historical group photo (public domain)"
    },
    {
        "url": "https://upload.wikimedia.org/wikipedia/commons/6/6c/Women_factory_workers_USinformation_conversion.jpg",
        "filename": "group_photo_3.jpg",
        "description": "Workers in factory (public domain)"
    },
    {
        "url": "https://upload.wikimedia.org/wikipedia/commons/1/1a/Vivian_Maier_Self_Portrait%2C_1955%2C_printed_2017_by_Steve_Rifkin.jpg",
        "filename": "portrait_1.jpg",
        "description": "Vivian Maier Self Portrait (public domain)"
    },
    {
        "url": "https://upload.wikimedia.org/wikipedia/commons/5/57/Man_with_hat%2C_Northern_California%2C_1947_-_by_Ansel_Adams.jpg",
        "filename": "portrait_2.jpg",
        "description": "Man with hat by Ansel Adams (public domain)"
    },
    # Corporate-style group photos
    {
        "url": "https://upload.wikimedia.org/wikipedia/commons/c/c4/NASA_HR_Staff_2022.jpg",
        "filename": "corporate_group_1.jpg",
        "description": "NASA HR Staff (public domain)"
    },
    {
        "url": "https://upload.wikimedia.org/wikipedia/commons/8/8c/NASA_jubilant_after_successful_SLS_launch_%28NHQ202211160030%29.jpg",
        "filename": "corporate_group_2.jpg",
        "description": "NASA staff celebrating (public domain)"
    },
    # Event photos
    {
        "url": "https://upload.wikimedia.org/wikipedia/commons/1/14/Audience_%285772962592%29.jpg",
        "filename": "event_1.jpg",
        "description": "Conference audience (Creative Commons)"
    },
    {
        "url": "https://upload.wikimedia.org/wikipedia/commons/1/1d/About_to_deliver_his_opening_address_at_the_50th_International_Antipiracy_Coalition_Conference.jpg",
        "filename": "event_2.jpg",
        "description": "Conference speaker with audience (public domain)"
    },
    {
        "url": "https://upload.wikimedia.org/wikipedia/commons/3/3e/Matti_O_Koskinen_businessman.jpg",
        "filename": "portrait_3.jpg",
        "description": "Business portrait (Creative Commons)"
    }
]

def download_image(url, output_path):
    """Download an image from URL and save it to output_path"""
    try:
        response = requests.get(url, stream=True, timeout=30)
        response.raise_for_status()  # Raise exception for HTTP errors
        
        # Check if the response content is an image
        content_type = response.headers.get('Content-Type', '')
        if not content_type.startswith('image/'):
            logger.warning(f"URL does not point to an image: {url}")
            return False
        
        # Open the image to validate it
        img = Image.open(BytesIO(response.content))
        img.verify()  # Validate image data
        
        # Save the image
        with open(output_path, 'wb') as f:
            f.write(response.content)
        
        # Get image dimensions
        img = Image.open(output_path)
        logger.info(f"Downloaded {os.path.basename(output_path)} ({img.width}x{img.height})")
        return True
        
    except requests.RequestException as e:
        logger.error(f"Request error for {url}: {e}")
        return False
    except Exception as e:
        logger.error(f"Error downloading {url}: {e}")
        return False

def download_samples():
    """Download all sample images"""
    logger.info(f"Downloading {len(SAMPLE_IMAGES)} sample images to {UPLOAD_DIR}")
    
    success_count = 0
    for idx, image_info in enumerate(SAMPLE_IMAGES, 1):
        url = image_info["url"]
        filename = image_info["filename"]
        description = image_info["description"]
        
        output_path = os.path.join(UPLOAD_DIR, filename)
        
        logger.info(f"[{idx}/{len(SAMPLE_IMAGES)}] Downloading {filename} - {description}")
        if download_image(url, output_path):
            success_count += 1
    
    logger.info(f"Downloaded {success_count} of {len(SAMPLE_IMAGES)} images successfully")
    return success_count

if __name__ == "__main__":
    try:
        download_samples()
        print(f"\nSample images downloaded to: {UPLOAD_DIR}")
    except Exception as e:
        logger.error(f"Unexpected error: {e}", exc_info=True)
        sys.exit(1)