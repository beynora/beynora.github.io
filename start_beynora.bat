@echo off
title BEYNORA v0.9 — Suite Soberana (Apple HIG)
color 0a

echo ===================================================================
echo   BEYNORA v0.9 — SUITE SOBERANA EN PISO CERO ^| APPLE HIG
echo   Modo Dual: WebApp Local-First ^& Quine Monolitico ($0.00/mes)
echo   Calculo Fiduciario Art. 93/95/96 LISR ^| Linter Forense ^| S1
echo ===================================================================
echo.

cd /d "%~dp0"

if "%1"=="--dev" goto dev_mode

:: 1. Modo Normal: Verificar Quine monolitico
if not exist "dist\beynora.html" (
    echo [COMPILANDO] Generando bundle WebApp y Quine monolitico...
    call npm run build
    cargo run --package beynora-core -j 1 -- --build-quine --lang es
    if errorlevel 1 (
        echo [ERROR] No se pudo compilar el Quine.
        pause
        exit /b 1
    )
)

echo [ESTADO] Quine monolitico listo en dist\beynora.html
echo [LANZANDO] Abriendo Beynora en modo aplicacion soberana...
echo.

where msedge >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    start msedge --app="%~dp0dist\beynora.html"
) else (
    where chrome >nul 2>&1
    if %ERRORLEVEL% EQU 0 (
        start chrome --app="%~dp0dist\beynora.html"
    ) else (
        start "" "%~dp0dist\beynora.html"
    )
)

echo Beynora esta en ejecucion en modo local-first (0 bits salientes).
timeout /t 3 >nul
exit /b 0

:dev_mode
echo [DEV] Iniciando dev server local de Vite en http://localhost:5174...
npm run dev
