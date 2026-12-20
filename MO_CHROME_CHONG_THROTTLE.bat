@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
rem ===========================================================================
rem  Mo Chrome cho KVPV voi co tat throttle timer cua tab an (Abigail dung
rem  Chrome tu 2026-12-19; ban Edge: MO_EDGE_CHONG_THROTTLE.bat).
rem  Tab an/khong focus thi Chrome ha timer xuong ~1 lan/6 giay (1 lan/phut
rem  khi intensive throttling) nen vong quet gan nhu dung.
rem  Phai dong HET Chrome truoc: process cu giu co cu, tab moi van bi throttle.
rem  Extension: nap Load unpacked mot lan trong dung profile (chrome://extensions
rem  -> Developer mode -> edge-addon). Chrome stable ban moi co the bo qua
rem  --load-extension tu command line nen file nay khong dua vao co do;
rem  extension tu nap lai khi code tren dia doi (host gui stamp).
rem  Profile: mac dinh Default + "Profile 1", doi bang KVPV_CHROME_PROFILE_1/2.
rem  gg_id dat trong kvpv-accounts.local.bat (gitignore) nhu ban Edge.
rem ===========================================================================
set "CHROME=C:\Program Files\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME%" set "CHROME=C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"
set "USER_DATA=%LOCALAPPDATA%\Google\Chrome\User Data"
if not defined KVPV_CDP_PORT set "KVPV_CDP_PORT=9222"
if not defined KVPV_CHROME_PROFILE_1 set "KVPV_CHROME_PROFILE_1=Default"
if not defined KVPV_CHROME_PROFILE_2 set "KVPV_CHROME_PROFILE_2=Profile 1"
set "FLAGS=--remote-debugging-address=127.0.0.1 --remote-debugging-port=%KVPV_CDP_PORT% --disable-background-timer-throttling --disable-backgrounding-occluded-windows --disable-renderer-backgrounding --disable-features=IntensiveWakeUpThrottling,CalculateNativeWinOcclusion"
if exist "%~dp0kvpv-accounts.local.bat" call "%~dp0kvpv-accounts.local.bat"
if not defined KVPV_GG_ID_1 goto :thieu_config
if not defined KVPV_GG_ID_2 goto :thieu_config
set "ACC1=https://play.choingay.vn/1046?platform=pc&gg_id=%KVPV_GG_ID_1%&mode=google"
set "ACC2=https://play.choingay.vn/1046?platform=pc&gg_id=%KVPV_GG_ID_2%&mode=google"

if not exist "%CHROME%" (
  echo [KVPV] Khong thay chrome.exe.
  pause
  exit /b 1
)
if not exist "%USER_DATA%\%KVPV_CHROME_PROFILE_1%\Preferences" (
  echo [KVPV] Khong thay profile "%KVPV_CHROME_PROFILE_1%" trong "%USER_DATA%".
  echo [KVPV] Mo Chrome binh thuong mot lan, dang nhap, dong Chrome, roi chay lai.
  pause
  exit /b 1
)
tasklist /FI "IMAGENAME eq chrome.exe" | find /I "chrome.exe" >nul
if not errorlevel 1 (
  echo [KVPV] Chrome dang chay. Dong HET cua so Chrome roi chay lai file nay.
  echo [KVPV] Neu khong dong, tab game van chay bang process cu va VAN bi throttle.
  pause
  exit /b 1
)

rem --- Native host phai tro vao dung thu muc nay (registry Chrome) ---
set "HOST_MANIFEST=%~dp0edge-addon\native\host-manifest.json"
set "REG_HOST="
for /f "tokens=2*" %%a in ('reg query "HKCU\Software\Google\Chrome\NativeMessagingHosts\com.kvpv.localwatch" /ve 2^>nul ^| find /I "REG_SZ"') do set "REG_HOST=%%b"
if /I not "%REG_HOST%"=="%HOST_MANIFEST%" (
  echo [KVPV] Native host Chrome dang tro sang "%REG_HOST%", dang cai lai tu thu muc nay...
  powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0edge-addon\native\install.ps1" -Browser Chrome
  if errorlevel 1 (
    echo [KVPV] Cai lai native host that bai, extension se khong dong bo duoc bundle.
    pause
    exit /b 1
  )
)

if exist "%~dp0MANIFEST.json" (
  for /f "tokens=2 delims=:," %%a in ('findstr /C:"\"buildId\"" "%~dp0MANIFEST.json"') do echo [KVPV] Build tren dia:%%a
)
echo [KVPV] Mo Chrome: acc1=%KVPV_CHROME_PROFILE_1%, acc2=%KVPV_CHROME_PROFILE_2%.
start "" "%CHROME%" --user-data-dir="%USER_DATA%" %FLAGS% --profile-directory="%KVPV_CHROME_PROFILE_1%" "%ACC1%"
timeout /t 4 /nobreak >nul
rem Acc 2 mo trong cung browser process: khong lap lai %FLAGS% (port CDP da bi giu).
start "" "%CHROME%" --user-data-dir="%USER_DATA%" --profile-directory="%KVPV_CHROME_PROFILE_2%" "%ACC2%"
exit /b 0

:thieu_config
echo [KVPV] Chua co gg_id tai khoan.
echo [KVPV] Copy kvpv-accounts.example.bat thanh kvpv-accounts.local.bat roi dien gg_id cua 2 acc vao.
pause
exit /b 1
