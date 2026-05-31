@echo off
setlocal enabledelayedexpansion

echo ==========================================
echo       Building PMS Report Application
echo ==========================================

:: Set paths
set ROOT_DIR=%~dp0
set DIST_DIR=%ROOT_DIR%dist
set FRONTEND_DIR=%ROOT_DIR%frontend
set BACKEND_DIR=%ROOT_DIR%backend

echo [1/6] Cleaning dist directory...
if exist "%DIST_DIR%" rd /s /q "%DIST_DIR%"
mkdir "%DIST_DIR%"
mkdir "%DIST_DIR%\backend"
mkdir "%DIST_DIR%\public"

echo [2/6] Building Frontend...
cd /d "%FRONTEND_DIR%"
call npm.cmd run build >>nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo Frontend build failed!
    exit /b %ERRORLEVEL%
)

echo [3/6] Building Backend (Webpack)...
cd /d "%BACKEND_DIR%"
call npm.cmd run webpack-build >>nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo Backend build failed!
    exit /b %ERRORLEVEL%
)

echo [4/6] Copying files to dist...
xcopy /s /e /y "%FRONTEND_DIR%\dist" "%DIST_DIR%\public">nul
copy "%BACKEND_DIR%\dist\server.js" "%DIST_DIR%\backend\server.js">nul
if exist "%BACKEND_DIR%\.env" (
    copy "%BACKEND_DIR%\.env" "%DIST_DIR%\backend\.env">nul
)
:: Copy package files for dependencies
copy "%BACKEND_DIR%\package.json" "%DIST_DIR%\backend\package.json">nul
copy "%BACKEND_DIR%\package-lock.json" "%DIST_DIR%\backend\package-lock.json">nul

:: Copy EJS templates for PDF reports
mkdir "%DIST_DIR%\templates">nul
xcopy /s /e /y "%BACKEND_DIR%\src\templates" "%DIST_DIR%\templates">nul


@REM echo [5/5] Installing production dependencies for backend...
@REM cd /d "%DIST_DIR%\backend"
@REM call npm install --production

echo [5/6] Creating start.bat in dist...

:: Try to find PORT in .env
set PORT=3000
if exist "%BACKEND_DIR%\.env" (
    for /f "tokens=2 delims==" %%a in ('findstr /B "PORT=" "%BACKEND_DIR%\.env"') do (
        set PORT=%%a
    )
)

(
echo @echo off
echo echo Starting PMS Report Server...
echo cd /d "%%~dp0backend"
echo start "PMS Backend" /b node server.js
echo echo Waiting for server to start on port %PORT%...
echo timeout /t 5 /nobreak ^> nul
echo start http://localhost:%PORT%
echo echo.
echo echo ==========================================
echo echo   Server is running at http://localhost:%PORT%
echo echo   Close this window to stop the server
echo echo ==========================================
echo pause ^> nul
echo taskkill /f /fi "windowtitle eq PMS Backend" /t
) > "%DIST_DIR%\start.bat"

cd /d "%ROOT_DIR%"
echo [6/6] Cleaning temp files...
cd frontend
rd /s /q dist
cd ..
cd backend
rd /s /q dist
cd ..
echo.
echo ==========================================
echo    Build Successful! 
echo    Location: %DIST_DIR%
echo    Run start.bat inside dist to launch.
echo ==========================================
