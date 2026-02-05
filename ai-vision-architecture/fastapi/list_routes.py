import sys
import os

# Add current directory to sys.path
sys.path.append(os.getcwd())

try:
    from main import app
    print("Successfully imported app from main.py")
    
    for route in app.routes:
        if hasattr(route, "path"):
            print(f"Path: {route.path}, Methods: {getattr(route, 'methods', 'N/A')}")
except Exception as e:
    print(f"Error: {e}")
