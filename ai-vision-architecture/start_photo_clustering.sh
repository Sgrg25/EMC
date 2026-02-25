#!/bin/bash
# Startup script for Photo Clustering System

# Ensure we are in the script's directory
cd "$(dirname "$0")"

echo "Starting Photo Clustering System..."
echo ""

# Check for venv
if [ ! -f "venv/bin/activate" ]; then
    echo "[ERROR] Virtual environment not found in venv/"
    echo "Please run the installation steps first."
    exit 1
fi

# Activate Virtual Environment for this script (to run python checks)
source venv/bin/activate

# Check if database is set up
cd db
echo "Checking database connection..."
python3 -c "import sys; sys.path.insert(0, '../backend'); from database import test_connection; result = test_connection(); sys.exit(0 if result else 1)"
if [ $? -ne 0 ]; then
    echo "[ERROR] Database connection failed!"
    echo "Please check your database configuration in db/.env"
    echo "Run 'python3 apply_schema.py' to set up the database first"
    cd ..
    exit 1
fi
echo "[OK] Database connection successful"
cd ..

# Start FastAPI server in a new Terminal window
echo "Starting FastAPI server..."
PROJECT_DIR="$(pwd)"

osascript -e "tell application \"Terminal\" to do script \"cd \\\"$PROJECT_DIR\\\" && source venv/bin/activate && cd backend && python3 -m uvicorn main:app --reload --port 8000\""

# Wait a moment for server to start
echo "Waiting for server to start..."
sleep 5

# Start Vite development server in a new Terminal window
echo "Starting React frontend..."
osascript -e "tell application \"Terminal\" to do script \"cd \\\"$PROJECT_DIR\\\" && npm run dev\""

echo ""
echo "Photo Clustering System is starting up!"
echo ""
echo "FastAPI server: https://events.digitalnexusai.com/api"
echo "React frontend: https://events.digitalnexusai.com"
echo ""
echo "API documentation: https://events.digitalnexusai.com/api/docs"
echo ""
echo "Press Enter to exit this script (servers will keep running)..."
read
