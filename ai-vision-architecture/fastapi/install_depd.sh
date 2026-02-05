#!/bin/bash
# Script to install all dependencies for the AI Vision API

set -e

echo "Installing AI Vision API Dependencies..."
echo "This may take several minutes, especially for ML packages."
echo ""

# Check for Python installation
if ! command -v python3 >/dev/null 2>&1; then
    echo "Error: Python3 is not installed or not in PATH. Please install Python first."
    exit 1
fi

echo "Python found:"
python3 --version
echo ""

# Check for virtual environment
if [ ! -d "venv" ]; then
    echo "Creating virtual environment..."
    python3 -m venv venv
    echo "Virtual environment created successfully."
else
    echo "Virtual environment already exists."
fi
echo ""

# Activate virtual environment
echo "Activating virtual environment..."
source venv/bin/activate
echo ""

# Upgrade pip
echo "Upgrading pip..."
python -m pip install --upgrade pip
echo ""

# Install requirements
echo "Installing requirements from requirements.txt..."
echo "This includes:"
echo "- FastAPI and web server packages"
echo "- MySQL database connector"
echo "- OpenCV for image processing"
echo "- PyTorch for deep learning"
echo "- Face recognition models"
echo ""
echo "Please be patient, this may take 5–10 minutes..."
echo ""

pip install -r requirements.txt --no-cache-dir

echo ""
echo "============================================"
echo "Installation completed successfully!"
echo "============================================"
echo ""
echo "You can now run ./start_api.sh to start the server."
echo ""
