@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
rem Cai native host Chrome + rut ngan buoc Load unpacked lan dau:
rem mo san chrome://extensions va copy duong dan edge-addon vao clipboard
rem (truoc day: tu mo trang, tu tim thu muc, tu go duong dan).
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0edge-addon\native\install.ps1" -Browser Chrome
if errorlevel 1 (
  pause
  exit /b 1
)
set "EXT_DIR=%~dp0edge-addon"
echo %EXT_DIR%| clip
echo [KVPV] Da copy duong dan extension vao clipboard: %EXT_DIR%
echo [KVPV] Chrome sap mo trang extensions: bat Developer mode -^> Load unpacked -^> Ctrl+V -^> Enter.
set "CHROME=C:\Program Files\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME%" set "CHROME=C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"
if exist "%CHROME%" start "" "%CHROME%" "chrome://extensions"
exit /b 0
