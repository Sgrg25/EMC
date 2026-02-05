#!/bin/bash

echo "Starting Face Recognition API from face_recog folder..."

# Start Face Recognition API in a new terminal
cd ../face_recog/fastapi || exit
python -m uvicorn face_api:app --reload --port 8001 &
FACE_API_PID=$!

echo ""

echo "Starting Main API..."

# Go back to original directory and start main API
cd - >/dev/null || exit
python main.py &
MAIN_API_PID=$!

echo ""
echo "Both APIs have been started:"
echo "- Face Recognition API is running on http://localhost:8001"
echo "- Main API is running on http://localhost:8000"
echo ""
echo "Press Ctrl+C to stop both APIs."

# Wait for both processes
wait $FACE_API_PID $MAIN_API_PID
