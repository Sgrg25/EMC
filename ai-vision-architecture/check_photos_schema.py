from backend.database import execute_query
import json

try:
    cols = execute_query("SHOW COLUMNS FROM photos")
    print(json.dumps(cols, default=str))
except Exception as e:
    print(e)
