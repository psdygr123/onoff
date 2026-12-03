@echo off
rem OnOff booth demo: start local server (no internet needed) and open the demo screen in full screen
start "OnOff demo server" powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve.ps1" -Open kiosk
