@echo off
:: Script to install all dependencies for the AI Vision API

echo Installing AI Vision API Dependencies...
echo This may take several minutes, especially for ML packages.
echo.

:: Check for Python installation
where python >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo Error: Python is not installed or not in PATH. Please install Python first.
    pause
    exit /b 1
)

echo Python found: 
python --version
echo.

:: Check for virtual environment
if not exist "venv\" (
    echo Creating virtual environment...
    python -m venv venv
    if %ERRORLEVEL% NEQ 0 (
        echo Error: Failed to create virtual environment.
        pause
        exit /b 1
    )
    echo Virtual environment created successfully.
) else (
    echo Virtual environment already exists.
)
echo.

:: Activate virtual environment
echo Activating virtual environment...
call venv\Scripts\activate.bat
echo.

:: Upgrade pip
echo Upgrading pip...
python -m pip install --upgrade pip
echo.

:: Install requirements
echo Installing requirements from requirements.txt...
echo This includes:
echo - FastAPI and web server packages
echo - MySQL database connector
echo - OpenCV for image processing
echo - PyTorch for deep learning
echo - Face recognition models
echo.
echo Please be patient, this may take 5-10 minutes...
echo.

pip install -r requirements.txt --no-cache-dir

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo Error: Failed to install some requirements.
    echo Please check your internet connection and try again.
    pause
    exit /b 1
)

echo.
echo ============================================
echo Installation completed successfully!
echo ============================================
echo.
echo You can now run start_api.bat to start the server.
echo.
pause
