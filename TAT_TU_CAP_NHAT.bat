@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
rem Kill switch: tu cap nhat MAC DINH BAT (lenh Abigail 2026-12-20), nen
rem tat = ghi 0 vao .git\kvpv-auto-update.txt (xoa file se thanh BAT lai).
rem Sau do moi commit moi lai cho duyet (DUYET_CAP_NHAT.bat) hoac git pull tay.
rem Bat lai: BAT_BAT_TU_CAP_NHAT.bat
for /f "delims=" %%d in ('git rev-parse --git-dir 2^>nul') do set "GITDIR=%%d"
if not defined GITDIR (
  echo [KVPV] Khong tim thay .git o thu muc nay.
  pause
  exit /b 1
)
> "%GITDIR%\kvpv-auto-update.txt" echo 0
echo [KVPV] Da tat tu cap nhat (kill switch). Cap nhat tiep theo can duyet hoac git pull tay.
pause
