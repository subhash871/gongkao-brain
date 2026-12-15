#!/usr/bin/env bash
set -euo pipefail

# 切换到脚本所在目录（支持直接双击从 Finder 启动）
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

# 补充 Homebrew / nvm 常见路径，避免 Finder 双击启动时 PATH 缺失 node
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if [ -d "$HOME/.nvm/versions/node" ]; then
  NVM_LATEST="$(ls -1 "$HOME/.nvm/versions/node" 2>/dev/null | sort -V | tail -n 1 || true)"
  if [ -n "${NVM_LATEST}" ] && [ -d "$HOME/.nvm/versions/node/${NVM_LATEST}/bin" ]; then
    export PATH="$HOME/.nvm/versions/node/${NVM_LATEST}/bin:$PATH"
  fi
fi

echo "=================================================="
echo "  考公智脑 · 上岸作战舱（macOS 一键启动器）"
echo "=================================================="
echo ""

# 1. 检测 Node.js >= 22（依赖内置 node:sqlite）
if ! command -v node >/dev/null 2>&1; then
  echo "[错误] 未检测到 Node.js。考公智脑需要 Node.js 22 或更高版本。"
  echo "请通过以下任一方式安装后重试："
  echo "  1) Homebrew: brew install node@22"
  echo "  2) 官网安装包: https://nodejs.org/"
  echo ""
  read -r -p "按回车键退出..."
  exit 1
fi

NODE_VER="$(node -v)"
NODE_MAJOR="$(node -p "parseInt(process.versions.node.split('.')[0], 10)")"
if [ "$NODE_MAJOR" -lt 22 ]; then
  echo "[错误] 当前 Node.js 版本为 ${NODE_VER}，需要 v22.0.0 或更高版本（内置 SQLite 支持）。"
  echo "请升级 Node.js 22+ 后重试：brew install node@22 或访问 https://nodejs.org/"
  echo ""
  read -r -p "按回车键退出..."
  exit 1
fi
echo "[✓] 检测到 Node.js ${NODE_VER}"

# 2. 首次运行自动安装依赖
if [ ! -d "node_modules" ]; then
  echo "[*] 首次启动：正在安装依赖（npm install）..."
  npm install
fi

# 3. 首次运行或构建缺失时自动执行生产构建
if [ ! -f ".next/BUILD_ID" ]; then
  echo "[*] 正在执行首次生产构建（npm run build），请稍候..."
  npm run build
fi

PORT="${PORT:-3000}"
LOCAL_URL="http://localhost:${PORT}"
LAN_IP="$(ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null || true)"

# 若本机 3000 端口已有服务在运行，直接唤起浏览器
if curl -fsS --max-time 2 "${LOCAL_URL}/api/profile" >/dev/null 2>&1; then
  echo "[✓] 检测到考公智脑已在 ${LOCAL_URL} 运行，正在打开浏览器..."
  open "${LOCAL_URL}"
  exit 0
fi

# 4. 启动本地服务并等待就绪后自动打开默认浏览器
SERVER_PID=""
cleanup() {
  if [ -n "${SERVER_PID}" ] && kill -0 "${SERVER_PID}" 2>/dev/null; then
    echo ""
    echo "[*] 正在关闭考公智脑本地服务..."
    kill "${SERVER_PID}" 2>/dev/null || true
    wait "${SERVER_PID}" 2>/dev/null || true
  fi
}
trap cleanup INT TERM EXIT

echo "[*] 正在启动本地服务..."
echo "    本机访问：${LOCAL_URL}"
if [ -n "${LAN_IP}" ]; then
  echo "    手机局域网连接：http://${LAN_IP}:${PORT}"
fi
echo ""
echo "（保持此终端窗口开启即可持续使用，按 Ctrl+C 可安全退出）"
echo ""

npx next start --hostname 0.0.0.0 --port "${PORT}" &
SERVER_PID=$!

# 等待服务就绪后自动打开浏览器
for _ in $(seq 1 40); do
  if ! kill -0 "${SERVER_PID}" 2>/dev/null; then
    echo "[错误] 本地服务启动失败，请检查上方报错日志。"
    read -r -p "按回车键退出..."
    exit 1
  fi
  if curl -fsS --max-time 1 "${LOCAL_URL}" >/dev/null 2>&1; then
    open "${LOCAL_URL}"
    break
  fi
  sleep 0.5
done

wait "${SERVER_PID}"
