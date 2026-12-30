@echo off
chcp 65001 >nul 2>&1
cd /d "%~dp0"
title ClubHub Launcher

echo ==========================================
echo   ClubHub - Campus Club Booking System
echo ==========================================
echo.
set "npm_config_registry=https://registry.npmmirror.com"

echo [1/4] Checking Node.js...
where node >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Node.js not found. Please install Node.js 22 LTS first.
  pause
  exit /b 1
)
for /f "delims=" %%v in ('node -v') do echo Node.js version: %%v

echo.
echo [2/4] Checking dependencies...
set "NEED_INSTALL=0"
if not exist "node_modules\.bin\tsx.cmd" set "NEED_INSTALL=1"
if "%NEED_INSTALL%"=="0" (
  node -e "require('better-sqlite3')" >nul 2>&1
  if errorlevel 1 set "NEED_INSTALL=1"
)

if "%NEED_INSTALL%"=="1" (
  echo Installing dependencies from npmmirror...
  where pnpm >nul 2>&1
  if not errorlevel 1 (
    call pnpm install --no-frozen-lockfile
    if errorlevel 1 (
      echo [WARN] pnpm install failed, trying npm install...
      call npm install --no-audit --no-fund
    )
  ) else (
    call npm install --no-audit --no-fund
  )
) else (
  echo Dependencies look good.
)

echo.
echo [3/4] Verifying native database module...
node -e "require('better-sqlite3')" >nul 2>&1
if errorlevel 1 (
  echo [WARN] better-sqlite3 failed to load. Rebuilding with npm...
  call npm install --no-audit --no-fund
  node -e "require('better-sqlite3')" >nul 2>&1
  if errorlevel 1 (
    echo [ERROR] Dependency check failed. Please screenshot this window and send it to AI.
    pause
    exit /b 1
  )
)

echo.
echo [4/4] Checking port 3456 and starting server at http://localhost:3456 ...
for /f "tokens=5" %%p in ('netstat -ano 2^>nul ^| findstr ":3456 " ^| findstr "LISTENING"') do (
  echo Closing previous process on port 3456 (PID %%p^)...
  taskkill /f /pid %%p >nul 2>&1
)
echo Keep this window open while using the app.
echo.
start "" cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:3456"
call node_modules\.bin\tsx.cmd src/server.ts
if errorlevel 1 (
  echo.
  echo [ERROR] Server stopped or failed to start. Please screenshot this window and send it to AI.
  pause
)
