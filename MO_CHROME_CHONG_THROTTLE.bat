@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
rem ===========================================================================
rem  Mo Chrome cho KVPV voi co tat throttle timer cua tab an.
rem  Chrome la trinh duyet chinh (ban Edge: MO_EDGE_CHONG_THROTTLE.bat).
rem  Tab an/khong focus thi Chrome ha timer xuong ~1 lan/6 giay (1 lan/phut
rem  khi intensive throttling) nen vong quet gan nhu dung.
rem
rem  Profile GAME RIENG: mac dinh %USERPROFILE%\.kvpv-chrome, KHONG dung
rem  User Data Chrome ca nhan. Nho vay Chrome ca nhan duoc mo song song,
rem  khong phai dong het Chrome; chi can dong cua so Chrome GAME (profile
rem  rieng) neu no dang chay bang co cu. Lan dau chay profile rieng trong:
rem  phai dang nhap lai 2 acc va Load unpacked extension edge-addon mot lan
rem  trong moi profile (Default + Profile 1) qua chrome://extensions ->
rem  Developer mode. Chrome stable ban moi bo qua --load-extension tu
rem  command line nen file nay khong dua vao co do; extension tu nap lai
rem  khi code tren dia doi (host gui stamp).
rem  Muon dung lai User Data ca nhan nhu ban cu: set
rem  KVPV_CHROME_USER_DATA=%LOCALAPPDATA%\Google\Chrome\User Data
rem  (khi do phai dong HET Chrome truoc khi chay).
rem  Profile doi bang KVPV_CHROME_PROFILE_1/2. gg_id dat trong
rem  kvpv-accounts.local.bat (gitignore) nhu ban Edge.
rem ===========================================================================
set "CHROME="
if defined KVPV_CHROME_EXE set "CHROME=%KVPV_CHROME_EXE%"
if not defined CHROME if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "CHROME=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not defined CHROME if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set "CHROME=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not defined CHROME if exist "%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe" set "CHROME=%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"
if not defined CHROME for /f "delims=" %%p in ('where chrome 2^>nul') do if not defined CHROME set "CHROME=%%p"
if not defined KVPV_CHROME_USER_DATA set "KVPV_CHROME_USER_DATA=%USERPROFILE%\.kvpv-chrome"
set "USER_DATA=%KVPV_CHROME_USER_DATA%"
if not defined KVPV_CDP_PORT set "KVPV_CDP_PORT=9222"
if not defined KVPV_CHROME_PROFILE_1 set "KVPV_CHROME_PROFILE_1=Default"
if not defined KVPV_CHROME_PROFILE_2 set "KVPV_CHROME_PROFILE_2=Profile 1"
set "FLAGS=--remote-debugging-address=127.0.0.1 --remote-debugging-port=%KVPV_CDP_PORT% --disable-background-timer-throttling --disable-backgrounding-occluded-windows --disable-renderer-backgrounding --disable-features=IntensiveWakeUpThrottling,CalculateNativeWinOcclusion"
if exist "%~dp0kvpv-accounts.local.bat" call "%~dp0kvpv-accounts.local.bat"
if not defined KVPV_GG_ID_1 goto :thieu_config
if not defined KVPV_GG_ID_2 goto :thieu_config
set "ACC1=https://play.choingay.vn/1046?platform=pc&gg_id=%KVPV_GG_ID_1%&mode=google"
set "ACC2=https://play.choingay.vn/1046?platform=pc&gg_id=%KVPV_GG_ID_2%&mode=google"

if not defined CHROME (
  echo [KVPV] Khong thay chrome.exe o Program Files, LocalAppData hay PATH.
  echo [KVPV] Cai Chrome, hoac set KVPV_CHROME_EXE=duong dan chrome.exe roi chay lai.
  pause
  exit /b 1
)
if not exist "%CHROME%" (
  echo [KVPV] Khong thay chrome.exe tai "%CHROME%".
  pause
  exit /b 1
)

rem --- Chi chan khi Chrome GAME (dung user-data-dir nay) dang chay bang co cu.
rem Chrome ca nhan (profile khac) mo song song khong sao.
set "GAME_RUNNING="
for /f "delims=" %%p in ('powershell.exe -NoProfile -Command "if (Get-CimInstance Win32_Process -Filter \"Name='chrome.exe'\" | Where-Object { $_.CommandLine -like '*--user-data-dir=*%USER_DATA%*' }) { '1' }" 2^>nul') do set "GAME_RUNNING=%%p"
if defined GAME_RUNNING (
  echo [KVPV] Chrome game ^(profile "%USER_DATA%"^) dang chay.
  echo [KVPV] Dong het cua so Chrome GAME roi chay lai file nay; Chrome ca nhan giu nguyen.
  echo [KVPV] Neu khong dong, tab game van chay bang process cu va VAN bi throttle, monitor khong thay CDP.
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

if not exist "%USER_DATA%\%KVPV_CHROME_PROFILE_1%\Preferences" (
  echo [KVPV] LAN DAU voi profile game rieng "%USER_DATA%":
  echo [KVPV]  1. Dang nhap lai 2 acc trong 2 cua so sap mo.
  echo [KVPV]  2. Moi cua so: mo chrome://extensions, bat Developer mode,
  echo [KVPV]     Load unpacked, chon thu muc "%~dp0edge-addon".
  echo [KVPV]  3. Bam extension, chon "Bat dong bo tab nay" cho tab game.
)
if exist "%~dp0MANIFEST.json" (
  for /f "tokens=2 delims=:," %%a in ('findstr /C:"\"buildId\"" "%~dp0MANIFEST.json"') do echo [KVPV] Build tren dia:%%a
)
echo [KVPV] Mo Chrome game: acc1=%KVPV_CHROME_PROFILE_1%, acc2=%KVPV_CHROME_PROFILE_2%, profile rieng "%USER_DATA%", CDP cong %KVPV_CDP_PORT%.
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
