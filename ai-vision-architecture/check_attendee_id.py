from backend.database import execute_query

try:
    cols = execute_query("SHOW COLUMNS FROM photos LIKE 'attendee_id'")
    if cols:
        print("FOUND")
    else:
        print("NOT FOUND")
except Exception as e:
    print(e)
