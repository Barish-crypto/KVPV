# KVPV console relay — Muse doc console ingame tu xa, khong can Tailscale.
# Chay 1 lenh trong thu muc KVPV:  powershell -ExecutionPolicy Bypass -File bridge\console-relay.ps1
# Mo 2 cua so: (1) bridge console-only o 127.0.0.1:3941, (2) SSH tunnel
# localhost.run (OpenSSH co san tren Windows) cho URL https://....lhr.life.
# Gui Muse URL do + token relay in o cua so (1). Dong cua so = dung relay.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Start-Process powershell -ArgumentList '-NoExit', '-Command', "Set-Location '$root'; node bridge/server.cjs console-relay"
Start-Sleep -Seconds 2
Write-Host 'Dang mo tunnel... URL https://....lhr.life se in o duoi, gui Muse kem token relay.'
ssh -o StrictHostKeyChecking=accept-new -R 80:127.0.0.1:3941 nokey@localhost.run
