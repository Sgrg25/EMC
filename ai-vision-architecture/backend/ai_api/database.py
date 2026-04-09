"""
Database connection and utilities for Photo Clustering API
Connects to PostgreSQL database with pgvector support.

Note: This is a hybrid version that provides both a singleton DatabaseManager (db_manager) 
for legacy compatibility and standalone execute_* functions for the V2 training pipeline.
"""

import os
import time
import logging
import threading
import numpy as np
import psycopg2
import psycopg2.pool
import psycopg2.extras
from typing import Optional, List, Dict, Any

try:
    from config import DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME
except ImportError:
    # Fallback to direct env lookups if not via config
    DB_HOST = os.getenv('DB_HOST', '10.0.0.46')
    DB_PORT = int(os.getenv('DB_PORT', '5432'))
    DB_USER = os.getenv('DB_USER', 'postgres')
    DB_PASSWORD = os.getenv('DB_PASSWORD', 'postgres')
    DB_NAME = os.getenv('DB_NAME', 'digitalnexusai_emc_db')

logger = logging.getLogger(__name__)

# Database configuration
DB_CONFIG = {
    'host': DB_HOST,
    'port': int(DB_PORT),
    'user': DB_USER,
    'password': DB_PASSWORD,
    'dbname': DB_NAME,
}

# -------------------------------------------------------------------
# pgvector adapter: transparently convert between numpy arrays and
# PostgreSQL vector columns.
# -------------------------------------------------------------------
try:
    from pgvector.psycopg2 import register_vector as _register_vector
    _PGVECTOR_AVAILABLE = True
except ImportError:
    _register_vector = None
    _PGVECTOR_AVAILABLE = False
    logger.warning("pgvector Python package not installed (pip install pgvector). Vector operations unavailable.")

def _adapt_numpy(arr):
    if isinstance(arr, np.ndarray):
        return psycopg2.extensions.AsIs("'[" + ",".join(str(float(x)) for x in arr.flatten()) + "]'::vector")
    return arr

psycopg2.extensions.register_adapter(np.ndarray, _adapt_numpy)


# -------------------------------------------------------------------
# Database Manager (Singleton)
# -------------------------------------------------------------------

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
        """Initializes the connection pool with retry logic (idempotent)."""
        if self._pool is not None:
            return True

        with self._init_lock:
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
                    if attempt < retries:
                        logger.warning(f"Connection attempt {attempt}/{retries} failed. Retrying in {delay}s...")
                        time.sleep(delay)
                    else:
                        logger.error(f"❌ Failed to create connection pool after {retries} attempts: {err}")
            return False

    def get_connection(self, retries=3):
        if self._pool is None:
            if not self.init_pool(retries=3, delay=1):
                raise Exception("Database connection pool not initialized")
        
        for _ in range(retries):
            try:
                conn = self._pool.getconn()
                if getattr(conn, 'closed', True):
                    # Discard dead connection
                    self._pool.putconn(conn, close=True)
                    continue
                conn.autocommit = True
                return conn
            except psycopg2.Error as err:
                logger.error(f"Error checking out connection: {err}")
                time.sleep(0.5)
        
        raise Exception("Failed to acquire a valid database connection from pool")

    def return_connection(self, conn):
        if self._pool and conn:
            try:
                is_closed = getattr(conn, 'closed', True)
                self._pool.putconn(conn, close=bool(is_closed))
            except Exception:
                pass


# Global Instance for legacy compatibility
db_manager = DatabaseManager()

def get_connection():
    return db_manager.get_connection()

def _return_connection(conn):
    db_manager.return_connection(conn)

def _register_pgvector(conn):
    if _PGVECTOR_AVAILABLE and _register_vector:
        try:
            _register_vector(conn)
        except Exception:
            pass

# -------------------------------------------------------------------
# Standalone Execute Functions (V2 Pipeline)
# -------------------------------------------------------------------

def execute_query(query: str, params: tuple = None) -> List[Dict[str, Any]]:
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
        if cursor: cursor.close()
        _return_connection(conn)

def execute_insert(query: str, params: tuple = None) -> int:
    conn = None
    cursor = None
    try:
        conn = get_connection()
        _register_pgvector(conn)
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
        if conn and not getattr(conn, 'closed', True):
            try: conn.rollback()
            except Exception: pass
        raise
    finally:
        if cursor: cursor.close()
        _return_connection(conn)

def execute_update(query: str, params: tuple = None) -> int:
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
        if conn and not getattr(conn, 'closed', True):
            try: conn.rollback()
            except Exception: pass
        raise
    finally:
        if cursor: cursor.close()
        _return_connection(conn)

def execute_many(query: str, params_list: List[tuple]) -> int:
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
        if conn and not getattr(conn, 'closed', True):
            try: conn.rollback()
            except Exception: pass
        raise
    finally:
        if cursor: cursor.close()
        _return_connection(conn)

class DatabaseTransaction:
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
        if self.conn:
            if exc_type:
                if not getattr(self.conn, 'closed', True):
                    try: self.conn.rollback()
                    except Exception: pass
            else:
                self.conn.commit()
            if self.cursor: self.cursor.close()
            _return_connection(self.conn)

def execute_query_safely(query: str, params: tuple = None) -> Optional[List[Dict[str, Any]]]:
    try: return execute_query(query, params)
    except Exception: return None

def execute_update_safely(query: str, params: tuple = None) -> int:
    try: return execute_update(query, params)
    except Exception: return 0

# Test connection on module load - attempt simple lazy pre-warm
threading.Thread(target=db_manager.init_pool, args=(5, 2), daemon=True).start()
