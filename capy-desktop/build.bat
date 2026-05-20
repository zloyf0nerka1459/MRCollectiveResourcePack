@echo off
REM Capy Desktop - local build script (Windows)
REM Builds the Electron desktop client and writes installers to .\dist\.
REM
REM Usage:
REM   build.bat              build for Windows (default)
REM   build.bat dir          quick unpacked build, no installer
REM   build.bat win          Windows installer (NSIS/portable/zip)
REM   build.bat linux        cross-build Linux AppImage/deb/tar.gz
REM
REM Output:
REM   capy-desktop\dist\     installers, portable archives, unpacked app

setlocal EnableDelayedExpansion

cd /d "%~dp0"

set "TARGET=%~1"
if "%TARGET%"=="" set "TARGET=host"

REM --- preflight ----------------------------------------------------
where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] node not found. Install Node.js ^>=18 from https://nodejs.org
  exit /b 1
)
where npm >nul 2>nul
if errorlevel 1 (
  echo [ERROR] npm not found.
  exit /b 1
)

for /f "tokens=*" %%v in ('node -p "process.versions.node.split('.')[0]"') do set NODE_MAJOR=%%v
if %NODE_MAJOR% LSS 18 (
  echo [ERROR] Node.js ^>=18 required.
  node -v
  exit /b 1
)

echo ^>^> Node version check OK
node -v
npm -v

REM --- install ------------------------------------------------------
if exist package-lock.json (
  echo ^>^> Installing dependencies ^(npm ci^)...
  call npm ci || exit /b 1
) else (
  echo ^>^> Installing dependencies ^(npm install^)...
  call npm install || exit /b 1
)

REM --- typecheck + build --------------------------------------------
echo ^>^> Typechecking...
call npm run typecheck || exit /b 1

echo ^>^> Building bundles...
call npm run build || exit /b 1

REM --- package ------------------------------------------------------
if /i "%TARGET%"=="dir" (
  echo ^>^> Packaging ^(unpacked dir, no installer^)...
  call npm run package:dir || exit /b 1
) else if /i "%TARGET%"=="win" (
  echo ^>^> Packaging for Windows...
  call npm run package:win || exit /b 1
) else if /i "%TARGET%"=="windows" (
  echo ^>^> Packaging for Windows...
  call npm run package:win || exit /b 1
) else if /i "%TARGET%"=="linux" (
  echo ^>^> Packaging for Linux...
  call npm run package:linux || exit /b 1
) else if /i "%TARGET%"=="host" (
  echo ^>^> Packaging for host OS ^(Windows^)...
  call npm run package || exit /b 1
) else (
  echo [ERROR] Unknown target: %TARGET%
  echo        Use one of: dir, win, linux, host
  exit /b 1
)

echo.
echo [OK] Done. Artifacts in:
echo      %cd%\dist\
dir /b dist 2>nul

endlocal
