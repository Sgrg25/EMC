# CI/CD Final Test - AI API Config
import os
from dotenv import load_dotenv

load_dotenv()

# API Configuration
API_TITLE = "Event Management Company API"
API_VERSION = "1.0.0"

# Database Configuration (PostgreSQL)
DB_HOST = os.getenv("DB_HOST", "localhost")
DB_PORT = int(os.getenv("DB_PORT", "5432"))
DB_USER = os.getenv("DB_USER", "postgres")
DB_PASSWORD = os.getenv("DB_PASSWORD", "")
DB_NAME = os.getenv("DB_NAME", "digitalnexusai_emc_db")

# SMTP / Email Configuration
SMTP_SERVER = os.getenv("SMTP_SERVER", "smtp.gmail.com")
SMTP_PORT = int(os.getenv("SMTP_PORT", "465"))
MAIL_USERNAME = os.getenv("MAIL_USERNAME", "aidenaicommunications@gmail.com")
MAIL_PASSWORD = os.getenv("MAIL_PASSWORD", "ysnuxtvlpyofloat")

# Frontend URL
FRONTEND_URL = os.getenv("FRONTEND_URL", "https://events.digitalnexusai.com")

# AWS SQS Configuration
AWS_SQS_QUEUE_URL = os.getenv("AWS_SQS_QUEUE_URL", "https://sqs.ap-south-1.amazonaws.com/104363824017/photo-clustering")

# Clustering Thresholds (env-configurable for post-deploy tuning)
CLUSTERING_THRESHOLD = float(os.getenv("CLUSTERING_THRESHOLD", "0.50"))
MERGE_THRESHOLD = float(os.getenv("MERGE_THRESHOLD", "0.50"))
PRE_CLUSTERING_THRESHOLD = float(os.getenv("PRE_CLUSTERING_THRESHOLD", "0.90"))

# Embedding Dimension (must match face model output)
EMBEDDING_DIM = int(os.getenv("EMBEDDING_DIM", "512"))

# Paths
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UPLOADS_DIR = os.path.join(BASE_DIR, "uploads")
DOWNLOADS_DIR = os.path.join(BASE_DIR, "downloads")
BANNERS_DIR = os.path.join(BASE_DIR, "banners")

# Ensure directories exist
os.makedirs(UPLOADS_DIR, exist_ok=True)
os.makedirs(DOWNLOADS_DIR, exist_ok=True)
os.makedirs(BANNERS_DIR, exist_ok=True)
