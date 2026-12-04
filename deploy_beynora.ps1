<#
.SYNOPSIS
    Pipeline soberano pre-flight y despliegue para Beynora v0.9.1 (Sistema 1 Puro).
    Construye Vite + Quine Rust, audita presupuesto (<=80 KB raw / <=27 KB gzip, <=350 DOM, Cero-Red/CSP),
    ejecuta pruebas Rust + Paridad + E2E Edge Headless y publica en GitHub Pages.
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

Write-Host "`n🛡️  INICIANDO PIPELINE SOBERANO: BEYNORA v0.9.1 (lang=$Lang)" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

Write-Host "`n[Paso 1/6] Compilando WebApp modular con Vite..." -ForegroundColor Yellow
npm run build
if ($LASTEXITCODE -ne 0) { throw "Fallo en npm run build." }
Write-Host "✅ Bundle dist_webapp generado." -ForegroundColor Green

Write-Host "`n[Paso 2/6] Compilando Quine HTML Monolítico (<=80 KB raw, <=27 KB gzip, 0 fetch)..." -ForegroundColor Yellow
cargo run --package beynora-core -j 1 -- --build-quine --lang $Lang
if ($LASTEXITCODE -ne 0) { throw "Fallo al compilar el Quine HTML." }

Write-Host "`n[Paso 3/6] Auditando presupuesto físico (raw + gzip), nodos DOM y Cero-Red..." -ForegroundColor Yellow
cargo run --package beynora-core -j 1 -- --audit-budget --lang $Lang
if ($LASTEXITCODE -ne 0) { throw "Auditoría de presupuesto/DOM/Cero-Red fallida." }
$rawBytes = [IO.File]::ReadAllBytes((Join-Path $PSScriptRoot "dist/beynora.html"))
$gzStream = New-Object IO.MemoryStream
$gzCodec = New-Object IO.Compression.GzipStream($gzStream, [IO.Compression.CompressionLevel]::Optimal, $true)
$gzCodec.Write($rawBytes, 0, $rawBytes.Length)
$gzCodec.Dispose()
$gzipLen = $gzStream.Length
Write-Host ("   🗜️  Peso comprimido Gzip Optimal: {0} bytes ({1:N2} KB / 27,000 B máx)" -f $gzipLen, ($gzipLen / 1024)) -ForegroundColor Cyan
if ($gzipLen -gt 27000) { throw "Presupuesto gzip superado: $gzipLen > 27000 bytes." }

Write-Host "`n[Paso 4/6] Ejecutando suite Rust (unit + Golden Suite N=20 con controles negativos)..." -ForegroundColor Yellow
cargo test --package beynora-core -j 1 -- --test-threads=1
if ($LASTEXITCODE -ne 0) { throw "Fallo en cargo test." }
Write-Host "✅ Suite Rust superada." -ForegroundColor Green

Write-Host "`n[Paso 5/6] Ejecutando pruebas JS y E2E Headless sobre dist/index.html..." -ForegroundColor Yellow
npm test
if ($LASTEXITCODE -ne 0) { throw "Fallo en npm test / compuerta E2E." }
Write-Host "✅ Compuerta E2E Headless superada." -ForegroundColor Green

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
node -e "const {execFileSync}=require('child_process'),fs=require('fs'); const bad=new RegExp('('+'523'+'31|duran'+'go|file:///c'+':|C:\\\\\\\\Use'+'rs\\\\\\\\)','i'); for(const f of execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0').filter(Boolean)){ if(bad.test(fs.readFileSync(f,'utf8'))){ console.error('OPSEC_LEAK='+f); process.exit(1);} } console.log('OPSEC_TRACKED_OK');"
if ($LASTEXITCODE -ne 0) { throw "Fuga OPSEC detectada en archivos rastreados por Git." }
Write-Host "✅ Artefactos dist/ listos y repo rastreado libre de fugas OPSEC." -ForegroundColor Green

if ($DryRun) {
    Write-Host "`n🎉 PRE-FLIGHT COMPLETADO EXITOSAMENTE (MODO DRY-RUN)." -ForegroundColor Green
    exit 0
}

Write-Host "`nEmpujando rama main hacia GitHub para activar GitHub Pages (.github/workflows/deploy_pages.yml)..." -ForegroundColor Yellow
git push origin main
if ($LASTEXITCODE -ne 0) { throw "Fallo en git push origin main." }
Write-Host "🎉 Push completado. GitHub Pages publicará en https://beynora.github.io/" -ForegroundColor Green
} finally {
    Pop-Location
}
