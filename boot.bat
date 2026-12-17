@echo off
rem Double-click to run the listener by hand. Keep it in the same folder as listener.js.
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (echo Node.js was not found. Install it from nodejs.org first. & pause & exit /b 1)
if not exist listener.js (echo listener.js must be in the same folder as this file. & pause & exit /b 1)
node listener.js
echo.
echo The listener has stopped.
pause
