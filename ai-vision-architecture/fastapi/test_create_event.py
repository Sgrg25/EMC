import requests

def test_create_event():
    url = "http://localhost:8000/face/events/create"
    data = {
        "name": "QR Verification Event",
        "date": "2026-02-05",
        "location": "Local Office",
        "time": "12:00",
        "admin_id": "1",
        "description": "Testing QR code URL format",
        "photography_service": "true",
        "data_retention": "3"
    }
    
    try:
        response = requests.post(url, data=data)
        print(f"Status: {response.status_code}")
        print(f"Response: {response.json()}")
        
        result = response.json()
        if result.get("status") == "success":
            print(f"SUCCESS: Event ID: {result.get('event_id')}")
            print(f"QR Code Path: {result.get('qr_code_path')}")
        else:
            print(f"FAILED: {result.get('message')}")
            
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    test_create_event()
