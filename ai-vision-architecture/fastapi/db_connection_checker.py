"""
Database Connection Checker

This script provides functions to check database connectivity and handle connection errors gracefully.
It can be imported by other modules to verify database connections before attempting operations.
"""

import logging
import time
import mysql.connector
from mysql.connector import Error as MySQLError
from mysql.connector.pooling import PooledMySQLConnection

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger("db_connection_checker")

# Import database module (optional, will work without it)
try:
    import database
    HAS_DATABASE_MODULE = True
except ImportError:
    logger.warning("Could not import database module")
    database = None
    HAS_DATABASE_MODULE = False

def check_db_connection(pool=None, connection=None, max_retries=3, retry_interval=2):
    """
    Check database connection and attempt to reconnect if needed
    
    Args:
        pool: Database connection pool (optional)
        connection: An existing database connection to check (optional)
        max_retries: Maximum number of connection attempts
        retry_interval: Seconds to wait between retries
        
    Returns:
        tuple: (is_connected, connection_object)
    """
    # If no pool or connection provided, try to use the imported database module
    if pool is None and connection is None and HAS_DATABASE_MODULE:
        pool = getattr(database, 'connection_pool', None)
    
    # Initialize connection status
    is_connected = False
    conn = None
    retries = 0
    
    while not is_connected and retries < max_retries:
        try:
            # Check existing connection if provided
            if connection is not None:
                # Try simple query to test connection
                try:
                    cursor = connection.cursor()
                    cursor.execute("SELECT 1")
                    cursor.fetchone()
                    cursor.close()
                    is_connected = True
                    conn = connection
                    break
                except (MySQLError, AttributeError):
                    # Connection is bad, close if possible and will try to get new one
                    try:
                        connection.close()
                    except:
                        pass
                    connection = None
            
            # Get connection from pool or create new one
            if not is_connected:
                if pool is not None:
                    conn = pool.get_connection()
                elif HAS_DATABASE_MODULE and hasattr(database, 'get_connection'):
                    conn = database.get_connection()
                else:
                    # No pool or database module with get_connection, can't proceed
                    logger.error("No database connection pool available")
                    break
                
                # Test connection
                cursor = conn.cursor()
                cursor.execute("SELECT 1")
                cursor.fetchone()
                cursor.close()
                is_connected = True
        
        except MySQLError as e:
            retries += 1
            logger.warning(f"Database connection attempt {retries} failed: {e}")
            
            # Close connection if it was created but is invalid
            if conn is not None:
                try:
                    conn.close()
                except:
                    pass
                conn = None
                
            # Wait before retrying
            if retries < max_retries:
                time.sleep(retry_interval)
    
    if not is_connected:
        logger.error(f"Failed to establish database connection after {max_retries} attempts")
    else:
        logger.info("Database connection verified successfully")
    
    return is_connected, conn

def execute_query_safely(query, params=None, connection=None):
    """
    Execute a query with improved error handling and connection retry
    
    Args:
        query: SQL query string
        params: Parameters for the query (tuple or None)
        connection: Database connection to use (if None, gets a new one)
        
    Returns:
        Query results or None on failure
    """
    is_connected, conn = check_db_connection(connection=connection)
    
    if not is_connected or conn is None:
        logger.error("No valid database connection available")
        return None
    
    # Keep track if we got a new connection (to properly close it)
    got_new_connection = connection is None
    
    try:
        cursor = conn.cursor(dictionary=True)
        cursor.execute(query, params or ())
        result = cursor.fetchall()
        cursor.close()
        return result
    
    except MySQLError as e:
        logger.error(f"Database query error: {e}")
        return None
    
    finally:
        # Only close if we got a new connection
        if got_new_connection and conn is not None:
            try:
                conn.close()
            except:
                pass

def execute_update_safely(query, params=None, connection=None, commit=True):
    """
    Execute an update/insert query with improved error handling
    
    Args:
        query: SQL query string
        params: Parameters for the query (tuple or None)
        connection: Database connection to use (if None, gets a new one)
        commit: Whether to commit the transaction (default True)
        
    Returns:
        Number of affected rows or None on failure
    """
    is_connected, conn = check_db_connection(connection=connection)
    
    if not is_connected or conn is None:
        logger.error("No valid database connection available")
        return None
    
    # Keep track if we got a new connection (to properly close it)
    got_new_connection = connection is None
    
    try:
        cursor = conn.cursor()
        cursor.execute(query, params or ())
        
        if commit:
            conn.commit()
        
        affected_rows = cursor.rowcount
        cursor.close()
        
        return affected_rows
    
    except MySQLError as e:
        logger.error(f"Database update error: {e}")
        # Try to rollback if there was an error and we were committing
        if commit:
            try:
                conn.rollback()
            except:
                pass
        return None
    
    finally:
        # Only close if we got a new connection
        if got_new_connection and conn is not None:
            try:
                conn.close()
            except:
                pass

def test_database():
    """Run tests to verify database connectivity and basic operations"""
    print("\n--- Database Connection Test ---")
    
    if not HAS_DATABASE_MODULE:
        print("❌ Database module not available. Cannot run tests.")
        return
    
    # Check connection
    is_connected, conn = check_db_connection()
    
    if not is_connected:
        print("❌ Could not connect to database.")
        return
    
    print("✅ Database connection successful")
    
    # Test simple query
    try:
        result = execute_query_safely("SELECT VERSION() as version")
        if result:
            print(f"✅ Database version: {result[0]['version']}")
        else:
            print("❌ Could not get database version")
    except Exception as e:
        print(f"❌ Query error: {e}")
    
    # Close connection if we got one
    if conn:
        try:
            conn.close()
            print("✅ Connection closed properly")
        except:
            print("❌ Error closing connection")

if __name__ == "__main__":
    # Run tests if script is executed directly
    test_database()