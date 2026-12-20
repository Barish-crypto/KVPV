@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
rem Bat tu dong cap nhat MOT LAN cho mai sau: ghi co vao .git\kvpv-auto-update.txt
rem (trong .git de commit merge khong trong duoc file tu duyet).
rem Mac dinh TAT: git pull tay van la duong chinh. Chi chay file nay khi
rem muon may tu fetch + build/test trong scratch + merge ban moi tu GitHub
rem ma khong can duyet tung commit. Tat lai: TAT_TU_CAP_NHAT.bat
for /f "delims=" %%d in ('git rev-parse --git-dir 2^>nul') do set "GITDIR=%%d"
if not defined GITDIR (
  echo [KVPV] Khong tim thay .git o thu muc nay.
  pause
  exit /b 1
)
> "%GITDIR%\kvpv-auto-update.txt" echo 1
echo [KVPV] Da bat tu cap nhat. Host/git-sync se tu ap dung commit moi sau khi build+test xanh.
echo [KVPV] Commit fail van bi quarantine, khong tu retry. Tat: TAT_TU_CAP_NHAT.bat
pause
