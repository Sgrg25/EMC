import sys
import os

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from database import execute_update

try:
    execute_update("ALTER TABLE events ADD COLUMN owner_phone VARCHAR(20);")
    print("Column added successfully!")
except Exception as e:
    print(f"Error: {e}")
