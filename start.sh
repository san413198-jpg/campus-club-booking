#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

if [ ! -d "node_modules" ]; then
  echo "[1/2] 首次运行，正在安装依赖..."
  pnpm install
fi

echo "[2/2] 启动服务：http://localhost:3456"
(sleep 2 && (command -v xdg-open >/dev/null 2>&1 && xdg-open http://localhost:3456 || command -v open >/dev/null 2>&1 && open http://localhost:3456 || true)) &
pnpm start
