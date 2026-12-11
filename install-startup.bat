@echo off
rem Run this once, in the folder that holds listener.js. It makes the listener start (hidden) every time you log in to Windows.
where node >nul 2>nul
if errorlevel 1 goto nonode
if not exist "%~dp0listener.js" goto nolistener
set /p KEY=Paste your key: 
set /p EXE=Full path to CommandLineStarter.exe (Enter = next to listener.js): 
set EXE=%EXE:"=%
> "%~dp0listener.cfg" echo key=%KEY%
if defined EXE >> "%~dp0listener.cfg" echo exe=%EXE%
set "VBS=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\CommandLineStarterListener.vbs"
> "%VBS%" echo Set s = CreateObject("WScript.Shell")
>> "%VBS%" echo s.CurrentDirectory = "%~dp0"
>> "%VBS%" echo s.Run "node listener.js", 0, False
wscript "%VBS%"
echo.
echo Done. The listener is running now and will start by itself at every login.
echo Settings are saved in listener.cfg. Check listener.log to see what it is doing.
echo If you move the folder, run this file again.
pause
exit /b 0
:nonode
echo Node.js was not found. Install it from nodejs.org first.
pause
exit /b 1
:nolistener
echo listener.js must be in the same folder as this file.
pause
exit /b 1
