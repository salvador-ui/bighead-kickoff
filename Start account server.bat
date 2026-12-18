@echo off
cd /d "%~dp0"
python account_server.py
if errorlevel 1 pause
