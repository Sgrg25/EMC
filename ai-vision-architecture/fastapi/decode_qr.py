import cv2
from pyzbar.pyzbar import decode
import os

def decode_qr(image_path):
    if not os.path.exists(image_path):
        print(f"Error: File {image_path} not found.")
        return None
    
    img = cv2.imread(image_path)
    decoded_objects = decode(img)
    
    if not decoded_objects:
        print("No QR code found in the image.")
        return None
    
    for obj in decoded_objects:
        return obj.data.decode('utf-8')

if __name__ == "__main__":
    # The last test event ID was likely 2 (based on previous run)
    # Check uploads/qrcodes/
    qr_path = os.path.join(os.path.dirname(os.getcwd()), "uploads", "qrcodes", "event_2_qr.png")
    print(f"Checking QR code at: {qr_path}")
    
    url = decode_qr(qr_path)
    if url:
        print(f"Decoded URL: {url}")
        if "http://localhost:5173/event/2" == url:
            print("VERIFICATION SUCCESSFUL: URL matches requested format.")
        else:
            print(f"VERIFICATION FAILED: URL {url} does not match expected format.")
    else:
        print("VERIFICATION FAILED: Could not decode QR code.")
