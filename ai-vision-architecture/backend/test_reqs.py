import subprocess
import sys

try:
    with open('requirements.txt', 'r') as f:
        print("requirements.txt parsed")
except Exception as e:
    print(f"Error: {e}")
