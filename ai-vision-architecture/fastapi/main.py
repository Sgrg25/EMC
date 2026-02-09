"""
Main API entry point for Event Management Company
This module serves as the primary entrypoint for all API functionality
"""

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
import logging
import uvicorn
import sys
import os
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

# Add the parent directory to sys.path to ensure imports work correctly
# Add the parent directory OR current directory to sys.path to ensure imports work correctly
# This fixes "ModuleNotFoundError" when running with uvicorn vs python directly
current_dir = os.path.dirname(os.path.abspath(__file__))
parent_dir = os.path.dirname(current_dir)
sys.path.append(current_dir)
sys.path.append(parent_dir)

# Import the API modules
try:
    from face_api import router as face_router
except ImportError as e:
    print(f"Error importing face_api: {e}")
    face_router = None

try:
    from clusters_api import router as clusters_router
except ImportError as e:
    print(f"Error importing clusters_api: {e}")
    clusters_router = None

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger("main_api")

# Create the main FastAPI application
app = FastAPI(
    title="Event Management Company API",
    description="API for face recognition and photo upload functionality",
    version="1.0.0"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For development - restrict in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Add exception handler for application-wide error handling
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Global exception: {str(exc)}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"message": "Internal server error", "detail": str(exc)}
    )

@app.get("/")
async def read_root():
    """Root endpoint with API information"""
    return {
        "app": "Event Management Company API",
        "version": "1.0.0",
        "status": "running",
        "endpoints": {
            "face": "/face/ (face detection and recognition)",
            "clusters": "/face/clusters/ (face clustering and upload endpoints)"
        }
    }

# Include the face API router
if face_router:
    app.include_router(face_router)
    logger.info("Included face recognition API router at /face (includes photo clustering)")
else:
    logger.warning("Face recognition API not available")

if clusters_router:
    app.include_router(clusters_router)
    logger.info("Included face clusters API router at /face/clusters")
else:
    logger.warning("Face clusters API not available")

# Mount static files for serving uploaded photos
uploads_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "uploads")
os.makedirs(uploads_dir, exist_ok=True)
logger.info(f"Uploads directory path: {uploads_dir}")

# Mount static files for serving downloads
downloads_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "downloads")
os.makedirs(downloads_dir, exist_ok=True)

# Custom StaticFiles to ensure CORS headers are present
class CORSStaticFiles(StaticFiles):
    async def get_response(self, path: str, scope):
        response = await super().get_response(path, scope)
        response.headers["Access-Control-Allow-Origin"] = "*"
        return response

try:
    # Mount using CORSStaticFiles
    app.mount("/uploads", CORSStaticFiles(directory=uploads_dir, html=True), name="uploads")
    logger.info(f"Mounted static files at /uploads serving from: {uploads_dir}")
    
    app.mount("/downloads", CORSStaticFiles(directory=downloads_dir, html=True), name="downloads")
    logger.info(f"Mounted static files at /downloads serving from: {downloads_dir}")

    # Mount banners directory
    banners_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "banners")
    if os.path.exists(banners_dir):
        app.mount("/banners", CORSStaticFiles(directory=banners_dir, html=True), name="banners")
        logger.info(f"Mounted static files at /banners serving from: {banners_dir}")
    else:
        logger.warning(f"Banners directory not found at: {banners_dir}")
except Exception as e:
    logger.error(f"Error mounting static files: {e}")

# Start the server if this script is run directly
if __name__ == "__main__":
    # Run the server with reload enabled for development
    # Use string format for reload to work
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)