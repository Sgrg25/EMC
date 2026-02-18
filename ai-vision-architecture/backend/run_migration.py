import sys
import os
from database import get_connection, execute_update

def run_migration(sql_file):
    print(f"Running migration: {sql_file}")
    
    if not os.path.exists(sql_file):
        print(f"Error: File {sql_file} not found")
        sys.exit(1)
        
    with open(sql_file, 'r') as f:
        sql_content = f.read()
        
    # Split by semicolon to handle multiple statements
    statements = [s.strip() for s in sql_content.split(';') if s.strip()]
    
    conn = get_connection()
    cursor = conn.cursor()
    
    try:
        for statement in statements:
            if statement:
                print(f"Executing: {statement[:50]}...")
                cursor.execute(statement)
        conn.commit()
        print("Migration successful")
    except Exception as e:
        conn.rollback()
        print(f"Migration failed: {e}")
    finally:
        cursor.close()
        conn.close()

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python run_migration.py <sql_file>")
        sys.exit(1)
    
    run_migration(sys.argv[1])
