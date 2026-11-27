@echo off
cd /d "%~dp0"
title KVPV Module Dashboard
start "KVPV dashboard server" cmd /c node dashboard\server.cjs
timeout /t 2 >nul
start "" http://127.0.0.1:8765
