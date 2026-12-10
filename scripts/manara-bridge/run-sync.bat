@echo off
chcp 65001 >nul
cd /d "%~dp0"
node sync-worker.mjs %*
exit /b %ERRORLEVEL%
