@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is required. Install Node.js 20 or later from https://nodejs.org/
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Installing project dependencies...
  call npm install
  if errorlevel 1 (
    echo Dependency installation failed.
    pause
    exit /b 1
  )
)

echo Starting Daymark at http://localhost:5173
call npm run dev
if errorlevel 1 (
  echo The development server stopped with an error.
  pause
  exit /b 1
)
endlocal
