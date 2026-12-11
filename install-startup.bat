@echo off
rem Run this once, in the folder that holds listener.js. It makes the listener start (hidden) every time you log in to Windows.
where node >nul 2>nul || (echo Node.js was not found. Install it from nodejs.org first. & pause & exit /b 1)
if not exist "%~dp0listener.js" (echo listener.js must be in the same folder as this file. & pause & exit /b 1)
set /p KEY=Paste your key: 
set "VBS=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\CommandLineStarterListener.vbs"
> "%VBS%" echo CreateObject("WScript.Shell").Run "cmd /c cd /d ""%~dp0"" ^&^& node listener.js --key %KEY%", 0, False
wscript "%VBS%"
echo.
echo Done. The listener is running now and will start by itself at every login.
echo If you move the folder, run this file again.
pause
