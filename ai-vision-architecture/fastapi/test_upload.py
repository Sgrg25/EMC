
import urllib.request
import urllib.parse
import mimetypes
import uuid
import os

def upload_file(url, file_path, fields):
    boundary = uuid.uuid4().hex
    items = []
    
    # Add fields
    for key, value in fields.items():
        items.append(f'--{boundary}')
        items.append(f'Content-Disposition: form-data; name="{key}"')
        items.append('')
        items.append(str(value))
        
    # Add file
    filename = os.path.basename(file_path)
    mime_type = mimetypes.guess_type(filename)[0] or 'application/octet-stream'
    
    with open(file_path, 'rb') as f:
        content = f.read()
        
    items.append(f'--{boundary}')
    items.append(f'Content-Disposition: form-data; name="files"; filename="{filename}"')
    items.append(f'Content-Type: {mime_type}')
    items.append('')
    items.append(content.decode('latin-1')) # Decode bytes to string for concatenation (hacky but works for simple test)
    
    items.append(f'--{boundary}--')
    items.append('')
    
    body = '\r\n'.join(items).encode('latin-1')
    
    headers = {
        'Content-Type': f'multipart/form-data; boundary={boundary}',
        'Content-Length': str(len(body))
    }
    
    req = urllib.request.Request(url, data=body, headers=headers, method='POST')
    
    try:
        with urllib.request.urlopen(req) as response:
            print(f"Status: {response.status}")
            print(response.read().decode())
    except urllib.error.HTTPError as e:
        print(f"HTTP Error: {e.code}")
        print(e.read().decode())
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    upload_file(
        "http://localhost:8000/face/folders/upload", 
        "test.jpg", 
        {"folder_name": "debug_upload_py", "event_id": "1", "photographer_id": "1"}
    )
