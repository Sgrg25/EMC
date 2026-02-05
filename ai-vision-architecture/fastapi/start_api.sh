#!/bin/bash

# Script to start the AI Vision API server
echo "Starting AI Vision API Server..."

# Change directory to the script's location
cd "$(dirname "$0")"

# Check for Python installation
if ! command -v python3 &> /dev/null; then
    echo "Error: Python 3 is not installed. Please install Python 3 first."
    exit 1
fi

# Check for virtual environment
if [ ! -d "venv" ]; then
    echo "Virtual environment not found. Creating one..."
    python3 -m venv venv
    if [ $? -ne 0 ]; then
        echo "Error: Failed to create virtual environment. Please install venv package."
        exit 1
    fi
fi

# Activate virtual environment
echo "Activating virtual environment..."
source venv/bin/activate || source venv/Scripts/activate

# Install requirements
echo "Installing requirements..."
pip install -r requirements.txt

# Check if the uploads directory exists
if [ ! -d "../uploads" ]; then
    echo "Creating uploads directory..."
    mkdir -p ../uploads
fi

# Start the server
echo "Starting server at http://localhost:8000"
uvicorn main:app --reload --host 0.0.0.0 --port 8000