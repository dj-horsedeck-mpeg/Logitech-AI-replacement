@echo off
:: ═══════════════════════════════════════════════════
::  Logi AI Overlay Launcher
::  Assigned to: MX Master 3S Scroll Wheel Click
::  Opens the AI overlay as a clean popup window
:: ═══════════════════════════════════════════════════

setlocal

set "OVERLAY_PATH=%~dp0overlay.html"
set "TARGET_URL=file:///%OVERLAY_PATH%"
netstat -an | find ":3000 " | find "LISTENING" >nul 2>nul
if %ERRORLEVEL% EQU 0 set "TARGET_URL=http://localhost:3000/overlay.html"
set WIN_SIZE=--window-size=800,736
set WIN_POS=--window-position=200,50

:: ── Try Chrome first ──
set CHROME_PATH=
for %%p in (
    "%ProgramFiles%\Google\Chrome\Application\chrome.exe"
    "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
    "%LocalAppData%\Google\Chrome\Application\chrome.exe"
) do (
    if exist %%p set CHROME_PATH=%%~p
)

if defined CHROME_PATH (
    start "" "%CHROME_PATH%" --app="%TARGET_URL%" %WIN_SIZE% %WIN_POS% --no-first-run --disable-extensions --user-data-dir="%TEMP%\logi-overlay-profile"
    exit /b 0
)

:: ── Try Edge ──
set EDGE_PATH=
for %%p in (
    "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
    "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
) do (
    if exist %%p set EDGE_PATH=%%~p
)

if defined EDGE_PATH (
    start "" "%EDGE_PATH%" --app="%TARGET_URL%" %WIN_SIZE% %WIN_POS% --no-first-run --disable-extensions --user-data-dir="%TEMP%\logi-overlay-profile-edge"
    exit /b 0
)

:: ── Fallback: open in default browser ──
start "" "%TARGET_URL%"
