@echo off
del "%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\CommandLineStarterListener.vbs"
echo Removed from startup. The copy running right now stops at your next restart,
echo or end "Node.js JavaScript Runtime" in Task Manager to stop it immediately.
pause
