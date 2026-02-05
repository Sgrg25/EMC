
import sys
import os
import traceback

# Add current directory to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

print("Testing database import...")
try:
    import database
    print("SUCCESS: database module imported.")
    
    if hasattr(database, 'execute_insert'):
        print("SUCCESS: execute_insert found.")
    else:
        print("ERROR: execute_insert NOT found in database module.")
        
    if hasattr(database, 'connection_pool') and database.connection_pool:
        print("SUCCESS: connection_pool initialized.")
    else:
        print("WARNING: connection_pool is None.")
        
except ImportError as e:
    print(f"IMPORT ERROR: {e}")
    traceback.print_exc()
except Exception as e:
    print(f"GENERAL ERROR: {e}")
    traceback.print_exc()
