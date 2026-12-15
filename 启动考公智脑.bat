@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ============================================================
echo   考公智脑 · 上岸作战舱 (Windows 一键启动器)
echo ============================================================
echo.
if not exist "node_modules" (
  echo [*] 首次启动：正在安装依赖 ^(npm install^)...
  call npm install
)
if not exist ".next\BUILD_ID" (
  echo [*] 首次启动：正在构建应用 ^(npm run build^)...
  call npm run build
)
set "LAN_IP="
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /R /C:"IPv4.*192\.168\." /C:"IPv4.*10\." /C:"IPv4.*172\."') do (
  if not defined LAN_IP set "LAN_IP=%%a"
)
if defined LAN_IP set "LAN_IP=%LAN_IP: =%"
echo [✓] 本机电脑访问：http://localhost:3000
if defined LAN_IP (
  echo [✓] 手机 APK / iOS / 浏览器局域网直连：http://%LAN_IP%:3000
) else (
  echo [i] 如需手机连接，请运行 ipconfig 查看本机局域网 IP 后访问 http://^<IP^>:3000
)
echo [i] 保持此窗口开启即可持续使用，关闭窗口将停止本地服务。
echo.
start "" cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:3000"
call npx next start --hostname 0.0.0.0 --port 3000
pause
