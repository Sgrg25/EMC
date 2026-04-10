from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
import logging
# CI/CD Trigger Test 2 - General API
import os
import sys
import uvicorn

# Add parent directory (backend/) to sys.path for shared imports
backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

# Disable albumentations version check to prevent timeout warnings
os.environ['ALBUMENTATIONS_DISABLE_VERSION_CHECK'] = '1'

from routers import auth, events, photos, organizer, photographer, contact
from routers import attendees as general_attendees
from routers import clustering as general_clustering
from routers import cinematic as cinematic_router
from config import API_TITLE, API_VERSION, UPLOADS_DIR, DOWNLOADS_DIR, BANNERS_DIR

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger("general_api")

app = FastAPI(
    title=f"{API_TITLE} - General",
    version=API_VERSION,
    description="General Purpose API for Event Management (Port 3001)"
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "https://events.digitalnexusai.com"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def startup_db_migration():
    from database import db_manager
    logger.info("Warming up PostgreSQL connection pool...")
    if not db_manager.init_pool(retries=15):
        logger.critical("Failed to connect to PostgreSQL. Requests will likely fail.")
        
    from database import execute_query, execute_update_safely, execute_update
    try:
        # First, ensure base schema is loaded since docker-entrypoint might not be fast enough
        def _table_exists(table: str) -> bool:
            rows = execute_query(
                "SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = %s",
                (table,)
            )
            return bool(rows)

        if not _table_exists('events') or not _table_exists('photos'):
            logger.info("Base tables missing. Loading schema.sql directly...")
            schema_path = os.path.join(backend_dir, "commons", "schema.sql")
            if os.path.exists(schema_path):
                with open(schema_path, 'r') as f:
                    schema_sql = f.read()
                
                # Split schema by semicolons to execute statements individually, minimizing errors on extensions
                statements = [s.strip() for s in schema_sql.split(';') if s.strip()]
                for stmt in statements:
                    try:
                        execute_update_safely(stmt)
                    except Exception as e:
                        # Some statements like CREATE EXTENSION might fail if already exists or lacks permissions, ignore.
                        pass
                logger.info("Schema loaded successfully from commons/schema.sql")
            else:
                logger.error(f"Schema file not found at {schema_path}")

        # PostgreSQL: check columns via information_schema
        def _column_exists(table: str, column: str) -> bool:
            rows = execute_query(
                "SELECT 1 FROM information_schema.columns WHERE table_name = %s AND column_name = %s",
                (table, column)
            )
            return bool(rows)

        # Events table migrations
        if _table_exists('events'):
            if not _column_exists('events', 'event_size'):
                logger.info("event_size column missing. Adding it...")
                execute_update_safely("ALTER TABLE events ADD COLUMN event_size VARCHAR(50) DEFAULT '1-300'")
                logger.info("Successfully added event_size column.")

            if not _column_exists('events', 'owner_email'):
                logger.info("owner_email column missing. Adding it...")
                execute_update_safely("ALTER TABLE events ADD COLUMN owner_email VARCHAR(255)")
                logger.info("Successfully added owner_email column.")

        # Photos table
        if _table_exists('photos'):
            if not _column_exists('photos', 'attendee_id'):
                logger.info("attendee_id column missing in photos. Adding it...")
                execute_update_safely("ALTER TABLE photos ADD COLUMN attendee_id INTEGER")
                execute_update_safely("CREATE INDEX IF NOT EXISTS idx_photos_attendee_id ON photos(attendee_id)")
                logger.info("Successfully added attendee_id to photos.")

        # Upload_jobs table
        if _table_exists('upload_jobs'):
            if not _column_exists('upload_jobs', 'attendee_id'):
                logger.info("attendee_id column missing in upload_jobs. Adding it...")
                execute_update_safely("ALTER TABLE upload_jobs ADD COLUMN attendee_id INTEGER")
                execute_update_safely("CREATE INDEX IF NOT EXISTS idx_upload_jobs_attendee_id ON upload_jobs(attendee_id)")
                logger.info("Successfully added attendee_id to upload_jobs.")

        # Transactions table
        if not _table_exists('transactions'):
            logger.info("transactions table missing. Creating it...")
            execute_update_safely("""
                CREATE TABLE IF NOT EXISTS transactions (
                    id SERIAL PRIMARY KEY,
                    event_id INTEGER REFERENCES events(id),
                    amount VARCHAR(50),
                    event_name VARCHAR(255),
                    event_owner VARCHAR(255),
                    organizer_name VARCHAR(255),
                    billing_email VARCHAR(255),
                    billing_name VARCHAR(255),
                    street_address TEXT,
                    city VARCHAR(100),
                    state VARCHAR(50),
                    pincode VARCHAR(20),
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            """)
            execute_update_safely("CREATE INDEX IF NOT EXISTS idx_transactions_event_id ON transactions(event_id)")
            logger.info("Successfully created transactions table.")
        else:
            # Table already exists, but we might need new columns
            if not _column_exists('transactions', 'event_name'):
                logger.info("event_name column missing in transactions. Adding it...")
                execute_update_safely("ALTER TABLE transactions ADD COLUMN event_name VARCHAR(255)")
            if not _column_exists('transactions', 'event_owner'):
                logger.info("event_owner column missing in transactions. Adding it...")
                execute_update_safely("ALTER TABLE transactions ADD COLUMN event_owner VARCHAR(255)")
            if not _column_exists('transactions', 'organizer_name'):
                logger.info("organizer_name column missing in transactions. Adding it...")
                execute_update_safely("ALTER TABLE transactions ADD COLUMN organizer_name VARCHAR(255)")
            
            # Ensure event_id is nullable (required for SET NULL on delete)
            try:
                execute_update_safely("ALTER TABLE transactions ALTER COLUMN event_id DROP NOT NULL")
                logger.info("Ensured transactions.event_id is nullable.")
            except Exception as ce:
                logger.warning(f"Could not alter transactions.event_id nullability: {ce}")

            # Re-add FK with ON DELETE SET NULL so deleting an event auto-nulls the reference
            try:
                execute_update_safely("ALTER TABLE transactions DROP CONSTRAINT IF EXISTS transactions_event_id_fkey")
                execute_update_safely(
                    "ALTER TABLE transactions ADD CONSTRAINT transactions_event_id_fkey "
                    "FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE SET NULL"
                )
                logger.info("transactions FK updated to ON DELETE SET NULL.")
            except Exception as ce:
                logger.warning(f"Could not update transactions FK constraint: {ce}")

        logger.info("Schema checks completed.")
    except Exception as e:
        logger.error(f"Auto-migration failed: {e}")

# Include Routers
app.include_router(auth.router)
app.include_router(events.router)
app.include_router(photos.router)
app.include_router(general_attendees.router)
app.include_router(general_clustering.router)
app.include_router(organizer.router)
app.include_router(photographer.router)
app.include_router(contact.router)
app.include_router(cinematic_router.router)

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Global exception: {str(exc)}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"message": "Internal server error", "detail": str(exc)}
    )

@app.get("/")
async def root():
    return {"message": "General API is running", "version": API_VERSION, "port": 3001}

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
    uvicorn.run("main:app", host="0.0.0.0", port=3001, reload=True)
