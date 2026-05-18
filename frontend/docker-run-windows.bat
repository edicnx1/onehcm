@echo off
setlocal enabledelayedexpansion

echo ========================================
echo Starting CNXOne Paie Frontend on Windows
echo ========================================

echo [1/4] Stopping existing container...
docker stop cnxone-paie-frontend 2>nul
docker rm cnxone-paie-frontend 2>nul

echo [2/4] Building Docker image...
docker build -t cnxone-paie-frontend:dev .

if %errorlevel% neq 0 (
    echo [ERROR] Build failed!
    exit /b 1
)

echo [3/4] Build successful!

echo [4/4] Starting container...

REM Get current directory with proper escaping
set "CURRENT_DIR=%CD%"
set "CURRENT_DIR=%CURRENT_DIR:\=/%"

REM For Windows paths with spaces, we need to handle them specially
docker run -d ^
  --name cnxone-paie-frontend ^
  -p 3000:3000 ^
  -v "%CURRENT_DIR%:/app" ^
  -v /app/node_modules ^
  -v /app/.next ^
  -e USE_MOCK_DATA=true ^
  -e CHOKIDAR_USEPOLLING=true ^
  -e WATCHPACK_POLLING=true ^
  -e NODE_OPTIONS="--max-old-space-size=4096" ^
  -e NEXT_TELEMETRY_DISABLED=1 ^
  cnxone-paie-frontend:dev

if %errorlevel% equ 0 (
    echo ========================================
    echo SUCCESS: App is running!
    echo ========================================
    echo Open your browser to: http://localhost:3000
    echo.
    echo Useful commands:
    echo   View logs: docker logs cnxone-paie-frontend
    echo   Stop app:   docker stop cnxone-paie-frontend
    echo   Start app:  docker start cnxone-paie-frontend
    echo   Shell:      docker exec -it cnxone-paie-frontend bash
    echo.
    echo Waiting 10 seconds for app to initialize...
    timeout /t 10 /nobreak >nul
    echo Opening browser...
    start http://localhost:3000
) else (
    echo [ERROR] Failed to start container!
    echo.
    echo Troubleshooting:
    echo 1. Check if port 3000 is already in use
    echo 2. Try running: docker logs cnxone-paie-frontend
    echo 3. Ensure Docker Desktop is running
)

pause
