import os
import sys

# Add current directory to path
sys.path.append(os.getcwd())

# Mock typical environment for face_api imports
os.environ["DB_HOST"] = "localhost"
os.environ["DB_NAME"] = "digitalnexusai_emc_db"

import qrcode
from PIL import Image

def verify_qr():
    event_id = 999
    target_url = f"http://localhost:5173/event/{event_id}"
    
    qr = qrcode.QRCode(version=1, error_correction=qrcode.constants.ERROR_CORRECT_H, box_size=10, border=4)
    qr.add_data(target_url)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")
    
    filename = f"test_event_{event_id}_qr.png"
    img.save(filename)
    print(f"QR code saved to {filename}")
    print(f"Encoded URL: {target_url}")
    
    # Optional: Read it back if possible (requires pyzbar or similar, but we can just check existence)
    if os.path.exists(filename):
        print("Verification successful: File created.")
        os.remove(filename)

if __name__ == "__main__":
    verify_qr()
