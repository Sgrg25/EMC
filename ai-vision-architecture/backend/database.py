"""
Database connection and utilities for Photo Clustering API
Connects to MySQL database for persistent storage
"""

import mysql.connector
from mysql.connector import pooling
import os
from dotenv import load_dotenv
from typing import Optional, List, Dict, Any
import logging

# Load environment variables from db/.env
# Get the project root directory (parent of fastapi/)
project_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
env_path = os.path.join(project_root, 'db', '.env')
load_dotenv(env_path)

logger = logging.getLogger(__name__)

# Database configuration
DB_CONFIG = {
    'host': os.getenv('DB_HOST', 'localhost'),
    'port': int(os.getenv('DB_PORT', 3306)),
    'user': os.getenv('DB_USER', 'root'),
    'password': os.getenv('DB_PASSWORD', ''),
    'database': os.getenv('DB_NAME', 'digitalnexusai_emc_db'),
    'pool_name': 'photo_clustering_pool',
    'pool_size': 32,  # Increased from 5 to handle concurrent uploads
    'pool_reset_session': True,
    'autocommit': True
}

# Create connection pool
try:
    connection_pool = pooling.MySQLConnectionPool(**DB_CONFIG)
    logger.info(f"Database connection pool created for {DB_CONFIG['database']}")
except mysql.connector.Error as err:
    logger.error(f"Error creating connection pool: {err}")
    connection_pool = None


def get_connection():
    """Get a connection from the pool"""
    if connection_pool:
        try:
            return connection_pool.get_connection()
        except mysql.connector.Error as err:
            logger.error(f"Error getting connection: {err}")
            raise
    else:
        raise Exception("Database connection pool not initialized")


def test_connection() -> bool:
    """Test database connection"""
    try:
        conn = get_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT 1")
        cursor.fetchone()
        cursor.close()
        conn.close()
        logger.info("Database connection test successful")
        return True
    except Exception as e:
        logger.error(f"Database connection test failed: {e}")
        return False


def execute_query(query: str, params: tuple = None) -> Optional[List[Dict[str, Any]]]:
    """
    Execute a SELECT query and return results as list of dictionaries
    
    Args:
        query: SQL query string
        params: Query parameters
        
    Returns:
        List of dictionaries representing rows
    """
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(query, params or ())
        results = cursor.fetchall()
        return results
    except mysql.connector.Error as err:
        logger.error(f"Query execution error: {err}")
        raise
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()


def execute_insert(query: str, params: tuple = None) -> int:
    """
    Execute an INSERT query and return the last inserted ID
    
    Args:
        query: SQL INSERT query
        params: Query parameters
        
    Returns:
        Last inserted row ID
    """
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor()
        cursor.execute(query, params or ())
        last_id = cursor.lastrowid
        conn.commit()
        return last_id
    except mysql.connector.Error as err:
        logger.error(f"Insert execution error: {err}")
        raise
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()


def execute_update(query: str, params: tuple = None) -> int:
    """
    Execute an UPDATE/DELETE query and return affected rows
    
    Args:
        query: SQL UPDATE or DELETE query
        params: Query parameters
        
    Returns:
        Number of affected rows
    """
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor()
        cursor.execute(query, params or ())
        affected = cursor.rowcount
        conn.commit()
        return affected
    except mysql.connector.Error as err:
        logger.error(f"Update execution error: {err}")
        raise
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()


def execute_many(query: str, params_list: List[tuple]) -> int:
    """
    Execute a query multiple times with different parameters (bulk insert)
    
    Args:
        query: SQL query
        params_list: List of parameter tuples
        
    Returns:
        Number of rows affected
    """
    try:
        conn = get_connection()
        cursor = conn.cursor()
        cursor.executemany(query, params_list)
        affected = cursor.rowcount
        conn.commit()
        cursor.close()
        conn.close()
        return affected
    except mysql.connector.Error as err:
        logger.error(f"Bulk execution error: {err}")
        raise


class DatabaseTransaction:
    """Context manager for database transactions"""
    
    def __init__(self):
        self.conn = None
        self.cursor = None
    
    def __enter__(self):
        self.conn = get_connection()
        self.conn.autocommit = False
        self.cursor = self.conn.cursor(dictionary=True)
        return self.cursor
    
    def __exit__(self, exc_type, exc_val, exc_tb):
        if exc_type is not None:
            self.conn.rollback()
            logger.error(f"Transaction rolled back due to error: {exc_val}")
        else:
            self.conn.commit()
        
        if self.cursor:
            self.cursor.close()
        if self.conn:
            self.conn.close()
        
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
if connection_pool:
    test_connection()
