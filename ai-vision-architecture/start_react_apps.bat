@echo off
echo Starting React applications...
echo.

REM Start the React application in the ai-vision-architecture folder
echo Starting main React application...
start cmd /k "cd %~dp0 && npm run dev"

REM Set default port for the second React application
set FACE_RECOG_PORT=5174

REM Start the React application in the face_recog folder with a different port
echo Starting face_recog React application...
start cmd /k "cd %~dp0\face_recog && set PORT=%FACE_RECOG_PORT% && npm run dev -- --port %FACE_RECOG_PORT%"

echo.
echo React applications have been started:
echo - Main React application: https://events.digitalnexusai.com
echo - Face Recognition React application: http://localhost:%FACE_RECOG_PORT%
echo.
echo Press any key to close this window...
pause >nul