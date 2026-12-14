@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
rem ===========================================================================
rem  Mo Edge cho KVPV voi co tat throttle timer cua tab an.
rem  Ly do: tab bi an/khong focus thi Chrome/Edge ha timer xuong ~1 lan/6 giay
rem  (va 1 lan/phut khi bi intensive throttling), nen vong quet combat gan nhu
rem  dung -> nhan vat "do cast" cho den khi bam lai tab.
rem  Cac co duoi day tat han co che do. Phai dong HET Edge truoc khi chay file
rem  nay, neu khong tab game se nam trong process cu va van bi throttle.
rem
rem  Preflight (2026-12-15, sau vu ca 5 companion khong cast):
rem   1. git pull --ff-only de bundle tren dia la ban moi nhat tren main.
rem   2. Junction .kvpv-edge-link phai ton tai va tro vao User Data that cua
rem      Edge. Thieu junction thi Edge tu tao profile TRONG o duong dan do:
rem      khong extension, khong session, automation khong chay ma khong bao loi.
rem   3. Native host trong registry phai tro vao dung thu muc nay. Tro sang
rem      thu muc cu (ban copy khac) thi extension dong bo bundle CU mai.
rem   4. --load-extension nap thang edge-addon trong thu muc nay, khong phu
rem      thuoc extension da cai tay trong tung profile (Default / Profile 3)
rem      co con ton tai / co ban moi hay khong.
rem ===========================================================================
set "EDGE=C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
set "PROFILE=%USERPROFILE%\.kvpv-edge-link"
set "REAL_USER_DATA=%LOCALAPPDATA%\Microsoft\Edge\User Data"
rem CDP chi nghe tren loopback. Doi port: set KVPV_CDP_PORT truoc khi chay
rem va chay monitor voi cung KVPV_CDP_PORT (mac dinh 9222).
if not defined KVPV_CDP_PORT set "KVPV_CDP_PORT=9222"
set "FLAGS=--remote-debugging-address=127.0.0.1 --remote-debugging-port=%KVPV_CDP_PORT% --disable-background-timer-throttling --disable-backgrounding-occluded-windows --disable-renderer-backgrounding --disable-features=IntensiveWakeUpThrottling,CalculateNativeWinOcclusion --load-extension=%~dp0edge-addon"
rem gg_id la dinh danh tai khoan, KHONG commit len repo. Dat trong file local
rem kvpv-accounts.local.bat (da gitignore) hoac bien moi truong KVPV_GG_ID_1/2.
rem Mau: kvpv-accounts.example.bat
if exist "%~dp0kvpv-accounts.local.bat" call "%~dp0kvpv-accounts.local.bat"
if not defined KVPV_GG_ID_1 goto :thieu_config
if not defined KVPV_GG_ID_2 goto :thieu_config
set "ACC1=https://play.choingay.vn/1046?platform=pc&gg_id=%KVPV_GG_ID_1%&mode=google"
set "ACC2=https://play.choingay.vn/1046?platform=pc&gg_id=%KVPV_GG_ID_2%&mode=google"

if not exist "%EDGE%" (
  echo [KVPV] Khong thay msedge.exe tai "%EDGE%".
  pause
  exit /b 1
)

tasklist /FI "IMAGENAME eq msedge.exe" | find /I "msedge.exe" >nul
if not errorlevel 1 (
  echo [KVPV] Edge dang chay. Dong HET cua so Edge roi chay lai file nay.
  echo [KVPV] Neu khong dong, tab game van chay bang process cu va VAN bi throttle.
  pause
  exit /b 1
)

rem --- 1. Keo ban moi nhat ve thu muc nay (chi fast-forward, khong ghi de) ---
if exist "%~dp0.git" (
  where git >nul 2>nul
  if not errorlevel 1 (
    echo [KVPV] Dang git pull --ff-only...
    git -C "%~dp0." pull --ff-only
    if errorlevel 1 echo [KVPV] CANH BAO: git pull khong thanh cong, se chay bang ban tren dia hien tai.
  )
)

rem --- 2. Junction profile: thieu thi tao, sai thi bao ro va dung ---
if not exist "%PROFILE%" (
  if not exist "%REAL_USER_DATA%" (
    echo [KVPV] Khong thay User Data cua Edge tai "%REAL_USER_DATA%".
    echo [KVPV] Mo Edge binh thuong mot lan, dang nhap 2 acc, dong Edge, roi chay lai file nay.
    pause
    exit /b 1
  )
  echo [KVPV] Chua co junction "%PROFILE%", dang tao tro vao User Data that...
  mklink /J "%PROFILE%" "%REAL_USER_DATA%" >nul
  if errorlevel 1 (
    echo [KVPV] Khong tao duoc junction. Chay thu cong: mklink /J "%PROFILE%" "%REAL_USER_DATA%"
    pause
    exit /b 1
  )
)
rem Junction dung thi Default\Preferences cua profile that phai thay duoc.
rem Khong thay = PROFILE la thu muc trong/sai, Edge se mo profile trang
rem khong extension khong session -> dung lai thay vi chay am tham.
if not exist "%PROFILE%\Default\Preferences" (
  echo [KVPV] "%PROFILE%" khong tro vao User Data that cua Edge ^(thieu Default\Preferences^).
  echo [KVPV] Xoa thu muc/junction do roi chay lai file nay de tao lai dung.
  pause
  exit /b 1
)
if not exist "%PROFILE%\Profile 3\Preferences" (
  echo [KVPV] CANH BAO: khong thay "Profile 3" trong User Data, acc 2 se mo profile moi trong.
)

rem --- 3. Native host phai tro vao dung thu muc nay ---
set "HOST_MANIFEST=%~dp0edge-addon\native\host-manifest.json"
set "REG_HOST="
for /f "tokens=2*" %%a in ('reg query "HKCU\Software\Microsoft\Edge\NativeMessagingHosts\com.kvpv.localwatch" /ve 2^>nul ^| find /I "REG_SZ"') do set "REG_HOST=%%b"
if /I not "%REG_HOST%"=="%HOST_MANIFEST%" (
  echo [KVPV] Native host dang tro sang "%REG_HOST%", khong phai thu muc nay.
  echo [KVPV] Dang cai lai dong bo tu thu muc nay...
  powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0edge-addon\native\install.ps1"
  if errorlevel 1 (
    echo [KVPV] Cai lai native host that bai, extension se khong dong bo duoc bundle.
    pause
    exit /b 1
  )
)

rem --- Bao build sap nap de doi chieu popup extension ---
if exist "%~dp0MANIFEST.json" (
  for /f "tokens=2 delims=:," %%a in ('findstr /C:"\"buildId\"" "%~dp0MANIFEST.json"') do echo [KVPV] Build tren dia:%%a
)
echo [KVPV] Mo Edge: acc1=Default, acc2=Profile 3, extension nap tu "%~dp0edge-addon".

start "" "%EDGE%" --user-data-dir="%PROFILE%" %FLAGS% --profile-directory=Default "%ACC1%"
timeout /t 4 /nobreak >nul
rem ---------------------------------------------------------------------------
rem Acc 2: Edge da chay san nen cua so Profile 3 mo trong CUNG browser process
rem (Edge forward tham so sang process dang giu user-data-dir). Vi vay TUYET DOI
rem KHONG lap lai %FLAGS% o day: --remote-debugging-port=9222 da bi process dau
rem giu, process thu 2 se chet im lang -> chi con 1 acc ma khong bao loi.
rem Co tat throttle la co cap process nen cua so acc 2 huong nguyen.
rem ---------------------------------------------------------------------------
start "" "%EDGE%" --user-data-dir="%PROFILE%" --profile-directory="Profile 3" "%ACC2%"
exit /b 0

:thieu_config
echo [KVPV] Chua co gg_id tai khoan.
echo [KVPV] Copy kvpv-accounts.example.bat thanh kvpv-accounts.local.bat roi dien gg_id cua 2 acc vao.
echo [KVPV] File local nay da duoc gitignore, khong bi day len GitHub.
pause
exit /b 1
