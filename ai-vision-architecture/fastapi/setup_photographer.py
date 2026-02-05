import hashlib
import sys
import os

# Add current directory to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from database import execute_insert, execute_query

def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

def setup_photographer():
    email = "demo@neelitech.com"
    password = "password123"
    hashed_pw = hash_password(password)
    
    print(f"Checking if user {email} exists...")
    existing = execute_query("SELECT id FROM users WHERE email = %s", (email,))
    
    if existing:
        print(f"User {email} already exists (ID: {existing[0]['id']}).")
        return
    
    print(f"Creating user {email}...")
    try:
        user_id = execute_insert(
            """
            INSERT INTO users (username, email, password_hash, full_name, organization, is_active)
            VALUES (%s, %s, %s, %s, %s, 1)
            """,
            ("demo_photographer", email, hashed_pw, "Demo Photographer", "Neelitech Demo Studios")
        )
        print(f"Successfully created user {email} with ID: {user_id}")
    except Exception as e:
        print(f"Error creating user: {e}")

if __name__ == "__main__":
    setup_photographer()
