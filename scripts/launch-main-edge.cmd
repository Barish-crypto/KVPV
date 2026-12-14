@echo off
if not defined KVPV_CDP_PORT set "KVPV_CDP_PORT=9222"
start "" "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --user-data-dir="C:\Users\admin\.kvpv-edge-link" --remote-debugging-address=127.0.0.1 --remote-debugging-port=%KVPV_CDP_PORT% --disable-background-timer-throttling --disable-backgrounding-occluded-windows --disable-renderer-backgrounding --disable-features=IntensiveWakeUpThrottling,CalculateNativeWinOcclusion --profile-directory=Default "https://play.choingay.vn/1046?platform=pc&gg_id=3495fd15a0a1f981&mode=google"
