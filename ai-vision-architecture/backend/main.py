from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
import logging
import os
import sys
import uvicorn

# Ensure the current directory is in sys.path for absolute imports
current_dir = os.path.dirname(os.path.abspath(__file__))
if current_dir not in sys.path:
    sys.path.append(current_dir)

# Disable albumentations version check to prevent timeout warnings
os.environ['ALBUMENTATIONS_DISABLE_VERSION_CHECK'] = '1'

from routers import auth, events, photos, clustering, attendees, organizer, photographer
from config import API_TITLE, API_VERSION, UPLOADS_DIR, DOWNLOADS_DIR, BANNERS_DIR

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger("modular_api")

app = FastAPI(
    title=API_TITLE,
    version=API_VERSION,
    description="Refactored Modular API for Event Management Company"
)

# CORS Documentation
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def startup_db_migration():
    from database import execute_query, execute_update_safely
    try:
        logger.info("Checking for event_size column...")
        results = execute_query("DESCRIBE events")
        columns = [row['Field'] for row in results]
        if 'event_size' not in columns:
            logger.info("event_size column missing. Adding it...")
            execute_update_safely("ALTER TABLE `events` ADD COLUMN `event_size` VARCHAR(50) DEFAULT '1-300' AFTER `data_retention` ")
            logger.info("Successfully added event_size column via auto-migration.")
        
        if 'owner_email' not in columns:
            logger.info("owner_email column missing. Adding it...")
            execute_update_safely("ALTER TABLE `events` ADD COLUMN `owner_email` VARCHAR(255) NULL AFTER `event_uuid` ")
            logger.info("Successfully added owner_email column via auto-migration.")
        else:
            logger.info("All columns already exist.")
    except Exception as e:
        logger.error(f"Auto-migration failed: {e}")

# Include Routers
app.include_router(auth.router)
app.include_router(events.router)
app.include_router(photos.router)
app.include_router(clustering.router)
app.include_router(attendees.router)
app.include_router(organizer.router)
app.include_router(photographer.router)

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Global exception: {str(exc)}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"message": "Internal server error", "detail": str(exc)}
    )

@app.get("/")
async def root():
    return {"message": "Modular API is running", "version": API_VERSION}

# Mount Static Files
class CORSStaticFiles(StaticFiles):
    async def get_response(self, path: str, scope):
        response = await super().get_response(path, scope)
        response.headers["Access-Control-Allow-Origin"] = "*"
        return response

app.mount("/uploads", CORSStaticFiles(directory=UPLOADS_DIR, html=True), name="uploads")
app.mount("/downloads", CORSStaticFiles(directory=DOWNLOADS_DIR, html=True), name="downloads")
if os.path.exists(BANNERS_DIR):
    app.mount("/banners", CORSStaticFiles(directory=BANNERS_DIR, html=True), name="banners")

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
