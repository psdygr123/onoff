@echo off
rem OnOff booth: start local server and open the scroll intro page (tour) in a normal window
start "OnOff demo server" powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve.ps1" -Open tour
