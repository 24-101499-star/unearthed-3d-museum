@echo off
setlocal
title THE LAST ERA - desktop
cd /d "%~dp0"

echo.
echo  THE LAST ERA - desktop launcher
echo  ===============================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo  [ERROR] Node.js was not found.
  echo          Install the LTS version from https://nodejs.org and run this file again.
  goto :fail
)
for /f "delims=" %%v in ('node -v') do set NODEVER=%%v
echo  Node.js %NODEVER% found.

if not exist "node_modules\three\package.json" (
  echo  Installing dependencies - first run only, this can take a minute...
  call npm install
  if errorlevel 1 (
    echo  [ERROR] npm install failed. Check your internet connection and try again.
    goto :fail
  )
) else (
  echo  Dependencies already installed.
)

echo.
echo  Starting the game server. Your browser opens at http://localhost:5173
echo  Keep this window open while you play. Press Ctrl+C here to stop.
echo.
call npm run dev:desktop
if errorlevel 1 (
  echo.
  echo  [ERROR] The game server stopped with an error. Read the messages above.
  goto :fail
)
goto :end

:fail
echo.
pause
exit /b 1

:end
echo.
pause
