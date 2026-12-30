@echo off
cd /d "%~dp0"
title ClubHub Launcher

echo ==========================================
echo   ClubHub - Campus Club Booking System
echo ==========================================
echo.
set "npm_config_registry=https://registry.npmmirror.com"

echo [1/3] Checking Node.js and pnpm...
node -v
if errorlevel 1 (
  echo [ERROR] Node.js not found.
  pause
  exit /b 1
)

echo [2/3] Installing dependencies if needed...
if not exist "node_modules" (
  call pnpm install
  if errorlevel 1 (
    echo [ERROR] pnpm install failed. Please screenshot this window and send it to AI.
    pause
    exit /b 1
  )
)

echo [3/3] Starting server on http://localhost:3456 ...
start "" cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:3456"
call pnpm start
if errorlevel 1 (
  echo [ERROR] pnpm start failed. Please screenshot this window and send it to AI.
  pause
)
