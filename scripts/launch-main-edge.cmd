@echo off
rem gg_id la dinh danh tai khoan, khong commit len repo: dat trong
rem kvpv-accounts.local.bat o thu muc goc repo (da gitignore) hoac bien
rem moi truong KVPV_GG_ID_1. Mau: kvpv-accounts.example.bat
if exist "%~dp0..\kvpv-accounts.local.bat" call "%~dp0..\kvpv-accounts.local.bat"
if not defined KVPV_GG_ID_1 (
  echo [KVPV] Chua co KVPV_GG_ID_1. Copy kvpv-accounts.example.bat thanh kvpv-accounts.local.bat roi dien gg_id acc chinh.
  pause
  exit /b 1
)
if not defined KVPV_CDP_PORT set "KVPV_CDP_PORT=9222"
start "" "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --user-data-dir="%USERPROFILE%\.kvpv-edge-link" --remote-debugging-address=127.0.0.1 --remote-debugging-port=%KVPV_CDP_PORT% --disable-background-timer-throttling --disable-backgrounding-occluded-windows --disable-renderer-backgrounding --disable-features=IntensiveWakeUpThrottling,CalculateNativeWinOcclusion --load-extension="%~dp0..\edge-addon" --profile-directory=Default "https://play.choingay.vn/1046?platform=pc&gg_id=%KVPV_GG_ID_1%&mode=google"
