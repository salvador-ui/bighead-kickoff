@echo off
cd /d "%~dp0"
python lan.py multiplayer.html
if errorlevel 1 pause
