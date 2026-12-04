<#
.SYNOPSIS
    Pipeline soberano pre-flight y despliegue para Beynora v0.6 (Sistema 1 Puro).
    Construye Vite + Quine Rust, audita presupuesto (<65 KB, <=350 DOM, Cero-Red/CSP),
    ejecuta pruebas Rust + Paridad + E2E Edge Headless y despliega dist/ en Cloudflare Pages.
.PARAMETER DryRun
    Ejecuta todas las compuertas sin desplegar en la nube.
#>

param (
    [switch]$DryRun = $false,
    [string]$Lang = "es"
)

$ErrorActionPreference = "Stop"
Push-Location $PSScriptRoot
try {

Write-Host "`n🛡️  INICIANDO PIPELINE SOBERANO: BEYNORA v0.6 (lang=$Lang)" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# 1. Build modular WebApp con Vite (modulePreload=false, assetsInlineLimit=0)
Write-Host "`n[Paso 1/6] Compilando WebApp modular con Vite..." -ForegroundColor Yellow
npm run build
if ($LASTEXITCODE -ne 0) { throw "Fallo en npm run build." }
Write-Host "✅ Bundle dist_webapp generado." -ForegroundColor Green

# 2. Compilación del Quine Monolítico HTML desde dist_webapp + SSOT
Write-Host "`n[Paso 2/6] Compilando Quine HTML Monolítico (<65 KB, 0 fetch, 0 data:text/css)..." -ForegroundColor Yellow
cargo run --package beynora-core -j 1 -- --build-quine --lang $Lang
if ($LASTEXITCODE -ne 0) { throw "Fallo al compilar el Quine HTML." }

# 3. Auditoría física de presupuesto, DOM y Cero-Red/CSP
Write-Host "`n[Paso 3/6] Auditando presupuesto físico, nodos DOM y Cero-Red..." -ForegroundColor Yellow
cargo run --package beynora-core -j 1 -- --audit-budget --lang $Lang
if ($LASTEXITCODE -ne 0) { throw "Auditoría de presupuesto/DOM/Cero-Red fallida." }

# 4. Golden Test Suite y Unit Tests en Rust (en serie para host 8 GB RAM)
Write-Host "`n[Paso 4/6] Ejecutando suite Rust (unit + Golden Suite N=20 con controles negativos)..." -ForegroundColor Yellow
cargo test --package beynora-core -j 1 -- --test-threads=1
if ($LASTEXITCODE -ne 0) { throw "Fallo en cargo test." }
Write-Host "✅ Suite Rust superada." -ForegroundColor Green

# 5. Paridad Isomórfica + Features + Compuerta E2E Real en Edge Headless
Write-Host "`n[Paso 5/6] Ejecutando pruebas JS y E2E Headless sobre dist/index.html..." -ForegroundColor Yellow
npm test
if ($LASTEXITCODE -ne 0) { throw "Fallo en npm test / compuerta E2E." }
Write-Host "✅ Compuerta E2E Headless superada." -ForegroundColor Green

# 6. Verificación de archivos de despliegue en dist/ (GitHub Pages + Cloudflare opcional)
Write-Host "`n[Paso 6/6] Verificando dist/index.html, dist/beynora.html, dist/.nojekyll y CSP..." -ForegroundColor Yellow
if (-not (Test-Path "dist/index.html") -or -not (Test-Path "dist/beynora.html") -or -not (Test-Path "dist/.nojekyll") -or -not (Test-Path "dist/_headers")) {
    throw "Faltan artefactos obligatorios en dist/."
}
$headersContent = Get-Content "dist/_headers" -Raw
if (-not ($headersContent -match "connect-src 'none'")) {
    throw "Falta connect-src 'none' en dist/_headers."
}
$htmlContent = Get-Content "dist/index.html" -Raw
if (-not ($htmlContent -match 'Content-Security-Policy' -and $htmlContent -match "connect-src 'none'")) {
    throw "Falta <meta http-equiv=`"Content-Security-Policy`"> con connect-src 'none' en dist/index.html."
}
Write-Host "✅ Artefactos dist/ listos para GitHub Pages y ejecución portable." -ForegroundColor Green

if ($DryRun) {
    Write-Host "`n🎉 PRE-FLIGHT COMPLETADO EXITOSAMENTE (MODO DRY-RUN)." -ForegroundColor Green
    exit 0
}

Write-Host "`nEmpujando rama main hacia GitHub para activar GitHub Pages (.github/workflows/deploy_pages.yml)..." -ForegroundColor Yellow
git push origin main
if ($LASTEXITCODE -ne 0) { throw "Fallo en git push origin main." }
Write-Host "🎉 Push completado. GitHub Pages publicará en https://memoestefani.github.io/beynora/" -ForegroundColor Green
} finally {
    Pop-Location
}
