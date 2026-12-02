@echo off
title Logi AI Prompt Builder — Replacement
color 0b
cls
echo.
echo   ══════════════════════════════════════════════
echo    ^🤖  Logi AI Prompt Builder ^— Alternative
echo   ══════════════════════════════════════════════
echo.

:: ── Try Node.js first (full features incl. Anthropic proxy) ──
where node >nul 2>nul
if %ERRORLEVEL% EQU 0 (
    echo   [OK] Node.js detected — full mode ^(all 3 AI providers^)
    echo   [INFO] Starting server on http://localhost:3000 ...
    echo.
    start "" /min cmd /k "node "%~dp0server.js""
    timeout /t 2 /nobreak >nul
    start "" "http://localhost:3000"
    echo   ┌───────────────────────────────────────────┐
    echo   ^│  Running at: http://localhost:3000         ^│
    echo   ^│  Providers:  Gemini / OpenAI / Anthropic  ^│
    echo   ^│  Press any key to STOP the server         ^│
    echo   └───────────────────────────────────────────┘
    echo.
    pause >nul
    echo   Stopping...
    for /f "tokens=5" %%a in ('netstat -aon ^| find "3000" ^| find "LISTENING"') do (
        taskkill /f /pid %%a >nul 2>nul
    )
    exit /b 0
)

:: ── Python fallback (Gemini + OpenAI only, no Anthropic proxy) ──
echo   [INFO] Node.js not found. Using Python ^(Gemini + OpenAI work fine^).
echo   [NOTE] Anthropic requires Node.js — get it free at nodejs.org
echo.

where python >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo   [ERROR] Neither Node.js nor Python found!
    echo.
    echo   Install one of:
    echo     Node.js ^(recommended^): https://nodejs.org
    echo     Python:                https://python.org
    echo.
    pause
    exit /b 1
)

echo   [OK] Python 3 found — starting server on http://localhost:3000 ...
echo.

start "" /min cmd /k "cd /d "%~dp0" && python -m http.server 3000"
timeout /t 2 /nobreak >nul
start "" "http://localhost:3000"

echo   ┌──────────────────────────────────────────────┐
    echo   ^│  Running at: http://localhost:3000            ^│
    echo   ^│  Providers:  Gemini ^(free^) + OpenAI ready    ^│
    echo   ^│  Note: Anthropic needs Node.js to work        ^│
    echo   ^│  Press any key to STOP the server             ^│
    echo   └──────────────────────────────────────────────┘
echo.
pause >nul

echo   Stopping server...
for /f "tokens=5" %%a in ('netstat -aon ^| find "3000" ^| find "LISTENING"') do (
    taskkill /f /pid %%a >nul 2>nul
)
echo   Done. Goodbye!
timeout /t 1 /nobreak >nul
