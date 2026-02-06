from database import execute_query
try:
    results = execute_query('SELECT folder_name, status FROM upload_jobs ORDER BY created_at DESC LIMIT 10')
    for r in results:
        print(f"{r['folder_name']} : {r['status']}")
except Exception as e:
    print(f"Error: {e}")
