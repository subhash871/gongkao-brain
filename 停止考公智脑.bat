@echo off
cd /d "%~dp0"
echo [GongKao Brain] Stopping server on port 3000 ...
powershell -NoProfile -Command "$c = Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue; if ($c) { $c | Select-Object -ExpandProperty OwningProcess -Unique | ForEach-Object { Stop-Process -Id $_ -Force; Write-Host 'Stopped PID:' $_ } } else { Write-Host 'No server listening on port 3000.' }"
pause
