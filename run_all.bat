@echo off
echo Starting Library Management System...

:: Start Backend in a new window
start cmd /k "echo Starting Backend... && cd backend && venv\Scripts\activate && python manage.py runserver"

:: Start Frontend in a new window
start cmd /k "echo Starting Frontend... && cd frontend && npm run dev"

echo Done! Two windows have been opened for the Backend and Frontend.
pause
