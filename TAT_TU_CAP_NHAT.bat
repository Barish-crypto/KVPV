@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
rem Tat tu dong cap nhat: xoa co .git\kvpv-auto-update.txt.
rem Sau do moi commit moi lai cho duyet (DUYET_CAP_NHAT.bat) hoac git pull tay.
for /f "delims=" %%d in ('git rev-parse --git-dir 2^>nul') do set "GITDIR=%%d"
if defined GITDIR if exist "%GITDIR%\kvpv-auto-update.txt" del "%GITDIR%\kvpv-auto-update.txt"
echo [KVPV] Da tat tu cap nhat. Cap nhat tiep theo can duyet hoac git pull tay.
pause
