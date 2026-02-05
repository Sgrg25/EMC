@echo off
echo Starting Face Recognition API from face_recog folder...
start cmd /k "cd ..\face_recog\fastapi && python -m uvicorn face_api:app --reload --port 8001"
echo.

echo Starting Main API...
start cmd /k "python main.py"
echo.

echo Both APIs have been started:
echo - Face Recognition API is running on http://localhost:8001
echo - Main API is running on http://localhost:8000
echo.
echo Press any key to close this window...
pause >nul