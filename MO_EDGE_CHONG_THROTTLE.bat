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
set "PROFILE=C:/Users/admin/.kvpv-edge-link"
rem CDP chi nghe tren loopback. Doi port: set KVPV_CDP_PORT truoc khi chay
rem va chay monitor voi cung KVPV_CDP_PORT (mac dinh 9222).
if not defined KVPV_CDP_PORT set "KVPV_CDP_PORT=9222"
set "FLAGS=--remote-debugging-address=127.0.0.1 --remote-debugging-port=%KVPV_CDP_PORT% --disable-background-timer-throttling --disable-backgrounding-occluded-windows --disable-renderer-backgrounding --disable-features=IntensiveWakeUpThrottling,CalculateNativeWinOcclusion"
set "ACC1=https://play.choingay.vn/1046?platform=pc&gg_id=3495fd15a0a1f981&mode=google"
set "ACC2=https://play.choingay.vn/1046?platform=pc&gg_id=3495fdcf53b37981&mode=google"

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
start "" "%EDGE%" --user-data-dir="%PROFILE%" %FLAGS% --profile-directory="Profile 3" "%ACC2%"
exit /b 0
