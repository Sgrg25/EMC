@echo off
REM Startup script for Photo Clustering System

REM Ensure we are in the script's directory
cd /d "%~dp0"

echo Starting Photo Clustering System...
echo.

REM Check for venv
if not exist "venv\Scripts\activate.bat" (
    echo [ERROR] Virtual environment not found in venv/
    echo Please run the installation steps first.
    pause
    exit /b 1
)

REM Activate Virtual Environment
call venv\Scripts\activate.bat

REM Check if database is set up
cd db
echo Checking database connection...
python -c "import sys; sys.path.insert(0, '../backend'); from database import test_connection; result = test_connection(); sys.exit(0 if result else 1)"
if %errorlevel% neq 0 (
    echo [ERROR] Database connection failed!
    echo Please check your database configuration in db/.env
    echo Run 'python apply_schema.py' to set up the database first
    cd ..
    pause
    exit /b 1
)
echo [OK] Database connection successful
cd ..

REM Start FastAPI server in a new window
echo Starting FastAPI server...
start "FastAPI Server" cmd /k "call venv\Scripts\activate.bat && cd backend && python -m uvicorn main:app --reload --port 8000"

REM Wait a moment for server to start
echo Waiting for server to start...
timeout /t 5 >nul

REM Start Vite development server in a new window
echo Starting React frontend...
start "React Frontend" cmd /k "npm run dev"

echo.
echo Photo Clustering System is starting up!
echo.
echo FastAPI server: https://events.digitalnexusai.com/api
echo React frontend: https://events.digitalnexusai.com
echo.
echo API documentation: https://events.digitalnexusai.com/api/docs
echo.
echo Use Ctrl+C in the windows to stop the servers when you're done.
pause