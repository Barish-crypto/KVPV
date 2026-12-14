@echo off
chcp 65001 >nul
setlocal
rem ===========================================================================
rem  Mo Edge cho KVPV voi co tat throttle timer cua tab an.
rem  Ly do: tab bi an/khong focus thi Chrome/Edge ha timer xuong ~1 lan/6 giay
rem  (va 1 lan/phut khi bi intensive throttling), nen vong quet combat gan nhu
rem  dung -> nhan vat "do cast" cho den khi bam lai tab.
rem  Cac co duoi day tat han co che do. Phai dong HET Edge truoc khi chay file
rem  nay, neu khong tab game se nam trong process cu va van bi throttle.
rem ===========================================================================
set "EDGE=C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
set "PROFILE=%USERPROFILE%\.kvpv-edge-link"
rem CDP chi nghe tren loopback. Doi port: set KVPV_CDP_PORT truoc khi chay
rem va chay monitor voi cung KVPV_CDP_PORT (mac dinh 9222).
if not defined KVPV_CDP_PORT set "KVPV_CDP_PORT=9222"
set "FLAGS=--remote-debugging-address=127.0.0.1 --remote-debugging-port=%KVPV_CDP_PORT% --disable-background-timer-throttling --disable-backgrounding-occluded-windows --disable-renderer-backgrounding --disable-features=IntensiveWakeUpThrottling,CalculateNativeWinOcclusion"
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
