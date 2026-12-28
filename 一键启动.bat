@echo off
chcp 65001 >nul
cd /d "%~dp0"
title 社遇 · 高校学生社团预约系统

echo ==========================================
echo   社遇 · 高校学生社团预约系统（快捷启动）
echo ==========================================
echo.

set "npm_config_registry=https://registry.npmmirror.com"

if not exist "node_modules" (
  echo [1/2] 首次运行，正在安装依赖...
  call pnpm install
  if errorlevel 1 (
    echo.
    echo [错误] 依赖安装失败，请检查 Node.js / pnpm 或网络设置。
    pause
    exit /b 1
  )
) else (
  echo [1/2] 检测到依赖已安装，跳过安装。
)

echo [2/2] 正在启动服务并打开浏览器 http://localhost:3456 ...
echo.
start "" cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:3456"
call pnpm start

if errorlevel 1 (
  echo.
  echo [错误] 服务启动失败。
  pause
)
