@echo off
cd /d "%~dp0"
title ClubHub - Campus Club Booking System

echo ==========================================
echo   ClubHub - Campus Club Booking System
echo ==========================================
echo.

set "npm_config_registry=https://registry.npmmirror.com"

if not exist "node_modules" (
  echo [1/2] Installing dependencies...
  call pnpm install
  if errorlevel 1 (
    echo.
    echo [ERROR] pnpm install failed. Please check Node.js / pnpm or network.
    pause
    exit /b 1
  )
) else (
  echo [1/2] Dependencies already installed.
)

echo [2/2] Starting server at http://localhost:3456 ...
echo.
start "" cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:3456"
call pnpm start

if errorlevel 1 (
  echo.
  echo [ERROR] Server failed to start.
  pause
)
