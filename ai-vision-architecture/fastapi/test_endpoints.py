import requests

def test_endpoint(url):
    try:
        response = requests.get(url)
        print(f"URL: {url}, Status: {response.status_code}, Content: {response.text[:100]}")
    except Exception as e:
        print(f"URL: {url}, Error: {e}")

test_endpoint("http://localhost:8000/")
test_endpoint("http://localhost:8000/face/ping")
test_endpoint("http://localhost:8000/face/organizer/events/1")
