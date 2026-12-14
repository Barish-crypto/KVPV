@echo off
chcp 65001 >nul
cd /d "%~dp0"
node live\approve-update.cjs
pause
