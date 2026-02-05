import sys
import os
import traceback

# Add current directory to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

print("Attempting to import face_api...")
try:
    import face_api
    print("SUCCESS: face_api imported.")
    if hasattr(face_api, 'router'):
        print("SUCCESS: router object found.")
    else:
        print("ERROR: router object NOT found in face_api.")
        
    if hasattr(face_api, 'app'):
        print("INFO: app object found in face_api.")
    else:
        print("INFO: app object NOT found in face_api (this explains why uvicorn face_api:app might fail).")
        
except ImportError as e:
    print(f"IMPORT ERROR: {e}")
    traceback.print_exc()
except Exception as e:
    print(f"GENERAL ERROR: {e}")
    traceback.print_exc()
