@echo off
chcp 65001 >nul
cd /d "%~dp0"
title KVPV Claude Play - bridge (dong cua so nay = dung bridge)

rem ===========================================================================
rem  BAT_CLAUDE_PLAY.bat - mo bridge de Muse dieu khien game KVPV tu xa.
rem  Huong dan day du: docs\CLAUDE_PLAY.md
rem
rem  - Mac dinh bridge chi nghe tren may nay (127.0.0.1:3940).
rem  - Chon tailnet khi Muse chay o may khac (qua Tailscale).
rem  - Cua so nay la nut dung: dong cua so hoac Ctrl+C la bridge tat.
rem  - Token chi in mot lan khi tao moi; khong chia se token cho ai khac.
rem ===========================================================================

where node >nul 2>nul
if errorlevel 1 (
  echo [LOI] Khong tim thay Node.js tren may nay.
  echo Hay cai Node.js ban LTS tu https://nodejs.org roi chay lai file nay.
  pause
  exit /b 1
)

if not exist "bridge\server.cjs" (
  echo [LOI] Khong thay bridge\server.cjs trong thu muc nay.
  echo Hay dat file BAT nay o goc repo KVPV, cung cap voi thu muc bridge.
  pause
  exit /b 1
)

echo ============================================================
echo   KVPV Claude Play - bridge dieu khien game
echo ============================================================
echo.
echo Truoc khi bat bridge, hay tu dang nhap game va vao dung nhan vat.
echo Muse khong nhan mat khau/OTP va khong dang nhap thay ban.
echo.
echo Chon cach ket noi:
echo   [1] Loopback (mac dinh) - chi may nay, 127.0.0.1:3940
echo   [2] Tailnet - Muse o may khac qua Tailscale, cong 3940
echo.
set "CHON="
set /p "CHON=Nhap 1 hoac 2 roi Enter (bo trong = 1): "

if "%CHON%"=="2" (
  set "KVPV_BRIDGE_TAILNET=1"
  echo.
  echo Da chon TAILNET: bridge se nghe tren IP Tailscale cua may nay.
  echo Dam bao Tailscale dang bat va ACL chi cho phep node Muse vao cong 3940.
) else (
  set "KVPV_BRIDGE_TAILNET="
  set "KVPV_BRIDGE_BIND="
  echo.
  echo Da chon LOOPBACK: bridge chi nghe tren 127.0.0.1:3940.
)

echo.
echo Dang khoi dong bridge... (click tho: TAT mac dinh)
echo Neu day la lan chay dau tien, server se in token mot lan duy nhat:
echo hay copy token do gui cho Muse trong chat. Token luu o
echo .kvpv-live\bridge-token.txt - tuyet doi khong commit len GitHub.
echo.
echo CUA SO NAY LA NUT DUNG: dong cua so hoac nhan Ctrl+C de tat bridge.
echo ============================================================
echo.

node bridge\server.cjs

echo.
echo Bridge da dung.
pause
