import requests
import os

BASE_URL = "http://localhost:8080"

def test_root():
    try:
        response = requests.get(f"{BASE_URL}/")
        assert response.status_code == 200
        print("✅ Root endpoint Check Passed")
    except Exception as e:
        print(f"❌ Root endpoint Check Failed: {e}")

def test_upload():
    # Create a dummy PDF
    with open("test.pdf", "wb") as f:
        f.write(b"%PDF-1.4 test pdf content")
    
    try:
        files = {'file': ('test.pdf', open('test.pdf', 'rb'), 'application/pdf')}
        response = requests.post(f"{BASE_URL}/upload", files=files)
        assert response.status_code == 200
        print("✅ Upload endpoint Check Passed")
    except Exception as e:
        print(f"❌ Upload endpoint Check Failed: {e}")
    finally:
        os.remove("test.pdf")

if __name__ == "__main__":
    test_root()
    test_upload()
    print("Backend tests completed.")
