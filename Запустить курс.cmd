@echo off
setlocal
cd /d "%~dp0"
set "ASTRO_TELEMETRY_DISABLED=1"
call npm.cmd run preview -- --host 127.0.0.1 --port 4321 --open
if errorlevel 1 pause
