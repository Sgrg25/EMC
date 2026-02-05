@echo off
:: Script to start the AI Vision API server on Windows

echo Starting AI Vision API Server...

:: Check for Python installation
where python >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo Error: Python is not installed or not in PATH. Please install Python first.
    pause
    exit /b 1
)

:: Check for virtual environment
if not exist "venv\" (
    echo Virtual environment not found. Creating one...
    python -m venv venv
    if %ERRORLEVEL% NEQ 0 (
        echo Error: Failed to create virtual environment. Please install venv package.
        pause
        exit /b 1
    )
)

:: Activate virtual environment
echo Activating virtual environment...
call venv\Scripts\activate.bat

:: Upgrade pip first
echo Upgrading pip...
python -m pip install --upgrade pip

:: Install requirements (this may take a while for ML packages)
echo Installing requirements (this may take several minutes for ML packages)...
pip install -r requirements.txt --no-cache-dir
if %ERRORLEVEL% NEQ 0 (
    echo Error: Failed to install requirements. Please check your internet connection.
    pause
    exit /b 1
)

:: Check if the uploads directory exists
if not exist "..\uploads\" (
    echo Creating uploads directory...
    mkdir ..\uploads
)

:: Start the server
echo.
echo ============================================
echo Starting server at http://localhost:8000
echo Face recognition models will load on first use
echo Press Ctrl+C to stop the server
echo ============================================
echo.
python main.py