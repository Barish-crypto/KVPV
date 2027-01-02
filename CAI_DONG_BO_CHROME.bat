@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
rem Cai native host Chrome + rut ngan buoc Load unpacked lan dau:
rem mo san chrome://extensions trong profile GAME RIENG (cung
rem KVPV_CHROME_USER_DATA voi MO_CHROME_CHONG_THROTTLE.bat, mac dinh
rem %USERPROFILE%\.kvpv-chrome) va copy duong dan edge-addon vao clipboard.
rem Lam lai cho profile acc 2 (Profile 1) neu chua nap extension o do.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0edge-addon\native\install.ps1" -Browser Chrome
if errorlevel 1 (
  pause
  exit /b 1
)
set "EXT_DIR=%~dp0edge-addon"
echo %EXT_DIR%| clip
echo [KVPV] Da copy duong dan extension vao clipboard: %EXT_DIR%
echo [KVPV] Chrome game sap mo trang extensions: bat Developer mode -^> Load unpacked -^> Ctrl+V -^> Enter.
set "CHROME="
if defined KVPV_CHROME_EXE set "CHROME=%KVPV_CHROME_EXE%"
if not defined CHROME if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "CHROME=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not defined CHROME if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set "CHROME=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not defined CHROME if exist "%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe" set "CHROME=%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"
if not defined CHROME for /f "delims=" %%p in ('where chrome 2^>nul') do if not defined CHROME set "CHROME=%%p"
if not defined KVPV_CHROME_USER_DATA set "KVPV_CHROME_USER_DATA=%USERPROFILE%\.kvpv-chrome"
if not defined KVPV_CHROME_PROFILE_1 set "KVPV_CHROME_PROFILE_1=Default"
if defined CHROME if exist "%CHROME%" start "" "%CHROME%" --user-data-dir="%KVPV_CHROME_USER_DATA%" --profile-directory="%KVPV_CHROME_PROFILE_1%" "chrome://extensions"
exit /b 0
