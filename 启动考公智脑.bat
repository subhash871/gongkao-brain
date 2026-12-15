@echo off
cd /d "%~dp0"
echo [GongKao Brain] Starting local server on http://localhost:3000 ...
echo [GongKao Brain] Keep this window open while using the app.
start "" cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:3000"
call npm run start
pause
