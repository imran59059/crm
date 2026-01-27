@echo off
echo Restarting Backend Server...
echo.

REM Kill existing node processes
taskkill /F /IM node.exe /T 2>nul

REM Wait a moment
timeout /t 2 /nobreak >nul

REM Start backend server
echo Starting backend server on port 5000...
cd /d "d:\Development\wazo\crm\crm\apis-crm"
start "CRM Backend" cmd /k "npm run dev"

echo.
echo Backend server restarted!
echo Check the new window for server logs.
pause
