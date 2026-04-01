"""
Database connection and utilities for Photo Clustering API
Connects to PostgreSQL database with pgvector support
"""

import os
import numpy as np
import psycopg2
import psycopg2.pool
import psycopg2.extras
from dotenv import load_dotenv
from typing import Optional, List, Dict, Any
import logging

# Load environment variables from db/.env
project_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
env_path = os.path.join(project_root, '.env')
load_dotenv(env_path)

logger = logging.getLogger(__name__)

# Database configuration
DB_CONFIG = {
    'host': os.getenv('DB_HOST', 'localhost'),
    'port': int(os.getenv('DB_PORT', 5432)),
    'user': os.getenv('DB_USER', 'postgres'),
    'password': os.getenv('DB_PASSWORD', 'postgres'),
    'dbname': os.getenv('DB_NAME', 'digitalnexusai_emc_db'),
}

# -------------------------------------------------------------------
# pgvector adapter: transparently convert between numpy arrays and
# PostgreSQL vector columns.
# -------------------------------------------------------------------
try:
    from pgvector.psycopg2 import register_vector
    _PGVECTOR_AVAILABLE = True
except ImportError:
    _PGVECTOR_AVAILABLE = False
    logger.warning("pgvector Python package not installed. Vector operations will be unavailable. Install with: pip install pgvector")


def _adapt_numpy(arr):
    """Convert numpy array to a string PostgreSQL can understand as a vector literal."""
    if isinstance(arr, np.ndarray):
        return psycopg2.extensions.AsIs("'[" + ",".join(str(float(x)) for x in arr.flatten()) + "]'::vector")
    return arr


# Register the numpy adapter globally so that execute_* helpers
# transparently send numpy arrays as vector literals.
psycopg2.extensions.register_adapter(np.ndarray, _adapt_numpy)

# Create connection pool with retry logic (for Docker startup)
import time
import threading

class DatabaseManager:
    """Thread-safe Singleton managing the PostgreSQL connection pool."""
    _instance = None
    _lock = threading.Lock()
    
    def __new__(cls):
        with cls._lock:
            if cls._instance is None:
                cls._instance = super(DatabaseManager, cls).__new__(cls)
                cls._instance._pool = None
                cls._instance._init_lock = threading.Lock()
            return cls._instance

    def init_pool(self, retries=10, delay=2):
        """Initializes the connection pool safely (idempotent)."""
        if self._pool is not None:
            return True

        with self._init_lock:
            # Double-checked locking
            if self._pool is not None:
                return True

            for attempt in range(1, retries + 1):
                try:
                    self._pool = psycopg2.pool.ThreadedConnectionPool(
                        minconn=2,
                        maxconn=32,
                        **DB_CONFIG
                    )
                    logger.info(f"✅ PostgreSQL connection pool initialized for {DB_CONFIG['dbname']}")
                    return True
                except psycopg2.Error as err:
                    logger.error(f"""
                        DB CONNECTION FAILED
                        Attempt: {attempt}/{retries}
                        Host: {DB_CONFIG['host']}
                        Port: {DB_CONFIG['port']}
                        User: {DB_CONFIG['user']}
                        Error: {err}
                        """)
                    if attempt < retries:
                        time.sleep(delay * attempt)
                    
            logger.error("❌ Failed to create connection pool after max attempts.")
            return False

    def get_connection(self):
        """Always ensures pool is ready before vending a connection."""
        if self._pool is None:
            logger.info("Connection pool was None, attempting lazy initialization...")
            if not self.init_pool(retries=3, delay=1):
                raise Exception("Database connection pool not initialized")
                
        try:
            conn = self._pool.getconn()
            conn.autocommit = True
            return conn
        except psycopg2.Error as err:
            logger.error(f"Error checking out connection: {err}")
            raise

    def return_connection(self, conn):
        """Safely returns the connection to the pool."""
        if self._pool and conn:
            try:
                self._pool.putconn(conn)
            except Exception:
                pass


# Export a global instance
db_manager = DatabaseManager()

# Pre-warm attempt on load, but won't permanently kill it if it fails
db_manager.init_pool(retries=5)


def get_connection():
    """Get a connection from the pool"""
    return db_manager.get_connection()


def _return_connection(conn):
    """Return a connection to the pool"""
    db_manager.return_connection(conn)


def test_connection() -> bool:
    """Test database connection"""
    conn = None
    try:
        conn = get_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT 1")
        cursor.fetchone()
        cursor.close()
        logger.info("Database connection test successful")
        return True
    except Exception as e:
        logger.error(f"Database connection test failed: {e}")
        return False
    finally:
        _return_connection(conn)


def _register_pgvector(conn):
    """Register pgvector type on a connection if available."""
    if _PGVECTOR_AVAILABLE:
        try:
            register_vector(conn)
        except Exception:
            pass  # extension may not be installed in this DB yet


def execute_query(query: str, params: tuple = None) -> Optional[List[Dict[str, Any]]]:
    """
    Execute a SELECT query and return results as list of dictionaries
    """
    conn = None
    cursor = None
    try:
        conn = get_connection()
        _register_pgvector(conn)
        cursor = conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)
        cursor.execute(query, params or ())
        results = [dict(row) for row in cursor.fetchall()]
        return results
    except psycopg2.Error as err:
        logger.error(f"Query execution error: {err}")
        raise
    finally:
        if cursor:
            cursor.close()
        _return_connection(conn)


def execute_insert(query: str, params: tuple = None) -> int:
    """
    Execute an INSERT query and return the last inserted ID.
    The query MUST include 'RETURNING id' at the end.
    If RETURNING is missing, it is appended automatically.
    """
    conn = None
    cursor = None
    try:
        conn = get_connection()
        _register_pgvector(conn)
        # Auto-append RETURNING id if not present
        q = query.rstrip().rstrip(';')
        if 'returning' not in q.lower():
            q += ' RETURNING id'
        cursor = conn.cursor()
        cursor.execute(q, params or ())
        row = cursor.fetchone()
        last_id = row[0] if row else None
        conn.commit()
        return last_id
    except psycopg2.Error as err:
        logger.error(f"Insert execution error: {err}")
        if conn:
            conn.rollback()
        raise
    finally:
        if cursor:
            cursor.close()
        _return_connection(conn)


def execute_update(query: str, params: tuple = None) -> int:
    """
    Execute an UPDATE/DELETE query and return affected rows
    """
    conn = None
    cursor = None
    try:
        conn = get_connection()
        _register_pgvector(conn)
        cursor = conn.cursor()
        cursor.execute(query, params or ())
        affected = cursor.rowcount
        conn.commit()
        return affected
    except psycopg2.Error as err:
        logger.error(f"Update execution error: {err}")
        if conn:
            conn.rollback()
        raise
    finally:
        if cursor:
            cursor.close()
        _return_connection(conn)


def execute_many(query: str, params_list: List[tuple]) -> int:
    """
    Execute a query multiple times with different parameters (bulk insert).
    Uses psycopg2.extras.execute_batch for efficiency.
    """
    conn = None
    cursor = None
    try:
        conn = get_connection()
        _register_pgvector(conn)
        cursor = conn.cursor()
        psycopg2.extras.execute_batch(cursor, query, params_list)
        affected = cursor.rowcount
        conn.commit()
        return affected
    except psycopg2.Error as err:
        logger.error(f"Bulk execution error: {err}")
        if conn:
            conn.rollback()
        raise
    finally:
        if cursor:
            cursor.close()
        _return_connection(conn)


class DatabaseTransaction:
    """Context manager for database transactions"""

    def __init__(self):
        self.conn = None
        self.cursor = None

    def __enter__(self):
        self.conn = get_connection()
        self.conn.autocommit = False
        _register_pgvector(self.conn)
        self.cursor = self.conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)
        return self.cursor

    def __exit__(self, exc_type, exc_val, exc_tb):
        if exc_type is not None:
            self.conn.rollback()
            logger.error(f"Transaction rolled back due to error: {exc_val}")
        else:
            self.conn.commit()

        if self.cursor:
            self.cursor.close()
        _return_connection(self.conn)

        return False  # Don't suppress exceptions


def execute_query_safely(query: str, params: tuple = None) -> Optional[List[Dict[str, Any]]]:
    """Execute query with internal error handling"""
    try:
        return execute_query(query, params)
    except Exception as e:
        logger.error(f"Safe query execution error: {e}")
        return None


def execute_update_safely(query: str, params: tuple = None) -> int:
    """Execute update with internal error handling"""
    try:
        return execute_update(query, params)
    except Exception as e:
        logger.error(f"Safe update execution error: {e}")
        return 0


# Test connection on module load
if db_manager._pool:
    test_connection()
