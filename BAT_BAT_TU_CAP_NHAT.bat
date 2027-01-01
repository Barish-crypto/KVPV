@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
rem Tu cap nhat MAC DINH BAT (lenh Abigail 2026-12-20): khong can chay file
rem nay. Chi can khi da tat bang TAT_TU_CAP_NHAT.bat (kill switch ghi 0 vao
rem .git\kvpv-auto-update.txt) va muon bat lai: ghi 1 de xoa kill switch
rem (trong .git de commit merge khong trong duoc file tu duyet).
rem May tu fetch + build/test trong scratch + merge ban moi tu GitHub,
rem extension tu reload + nap lai tab, khong duyet/pull/reload tay.
rem Tat: TAT_TU_CAP_NHAT.bat
for /f "delims=" %%d in ('git rev-parse --git-dir 2^>nul') do set "GITDIR=%%d"
if not defined GITDIR (
  echo [KVPV] Khong tim thay .git o thu muc nay.
  pause
  exit /b 1
)
> "%GITDIR%\kvpv-auto-update.txt" echo 1
echo [KVPV] Da bat tu cap nhat. Host/git-sync se tu ap dung commit moi sau khi build+test xanh.
echo [KVPV] Commit fail bi quarantine, tu retry sau 60 giay toi da 5 lan, sau do can duyet tay. Tat: TAT_TU_CAP_NHAT.bat
pause
