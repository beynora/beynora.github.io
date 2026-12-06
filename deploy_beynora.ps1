<#
.SYNOPSIS
    Pipeline soberano pre-flight y despliegue para Beynora v4.0.0 (Universal + Multi-Quine Dual MX/INTL + RTL Nativo).
    Construye Vite dual (dist_webapp_mx/ + dist_webapp_intl/) + Multi-Quine Rust (--lang all), audita presupuesto
    (<=280 KB raw / <=95 KB gzip RFC 6928, <=240 DOM vivo / <=420 techo, Cero-Red/CSP, P5), emite satélites HTML + SHA256SUMS.txt,
    ejecuta pruebas Rust + Paridad + Legibilidad + Arquetipos + E2E Edge Headless
    y publica en GitHub Pages + espejo portable sin dependencia de terceros.
.PARAMETER DryRun
    Ejecuta todas las compuertas sin desplegar en la nube.
#>

param (
    [switch]$DryRun = $false,
    [string]$Lang = "all"
)

$ErrorActionPreference = "Stop"
Push-Location $PSScriptRoot
try {

Write-Host "`n🛡️  INICIANDO PIPELINE SOBERANO: BEYNORA v4.0.0 (lang=$Lang)" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

Write-Host "`n[Paso 1/6] Compilando WebApp dual MX/INTL con Vite..." -ForegroundColor Yellow
npm run build
if ($LASTEXITCODE -ne 0) { throw "Fallo en npm run build." }
Write-Host "✅ Bundles dist_webapp_mx/ y dist_webapp_intl/ generados." -ForegroundColor Green

Write-Host "`n[Paso 2/6] Compilando y auditando Multi-Quine HTML (<=280 KB raw, C=0 bits, P5)..." -ForegroundColor Yellow
cargo run --package beynora-core -j 1 -- --build-quine --lang $Lang --audit-budget
if ($LASTEXITCODE -ne 0) { throw "Fallo al compilar o auditar los Quines HTML." }

Write-Host "`n[Paso 3/6] Auditando peso Gzip Optimal (<=95,000 B / <=280,000 B raw RFC 6928) en cada Quine emitido..." -ForegroundColor Yellow
node -e "const fs=require('fs'),z=require('zlib'); const targets=['dist/index.html','dist/beynora.html','dist/es-mx/index.html','dist/en-us/index.html','dist/fr-fr/index.html','dist/he-il/index.html']; for(const p of targets){ if(!fs.existsSync(p)) throw new Error('Falta '+p); const b=fs.readFileSync(p), g=z.gzipSync(b,{level:9}).length; console.log('   ',p.padEnd(28),b.length,'B raw |',g,'B gz'); if(b.length>280000||g>95000) throw new Error('Presupuesto excedido en '+p+': '+b.length+' raw / '+g+' gz'); }"
if ($LASTEXITCODE -ne 0) { throw "Presupuesto gzip superado." }

Write-Host "`n[Paso 4/6] Ejecutando suite Rust (unit + Golden Suite)..." -ForegroundColor Yellow
cargo test --package beynora-core -j 1 -- --test-threads=1
if ($LASTEXITCODE -ne 0) { throw "Fallo en cargo test." }
Write-Host "✅ Suite Rust superada." -ForegroundColor Green

Write-Host "`n[Paso 5/6] Ejecutando pruebas JS, Legibilidad y E2E Edge Headless Multi-Quine..." -ForegroundColor Yellow
npm test
if ($LASTEXITCODE -ne 0) { throw "Fallo en npm test / compuerta E2E." }
Write-Host "✅ Compuertas JS + E2E Headless superadas." -ForegroundColor Green

Write-Host "`n[Paso 6/6] Verificando artefactos dist/, satélites, SHA256SUMS.txt, lang_manifest.json y OPSEC..." -ForegroundColor Yellow
foreach ($req in @(
    "dist/index.html", "dist/beynora.html", "dist/lang_manifest.json", "dist/.nojekyll", "dist/_headers",
    "dist/SHA256SUMS.txt", "dist/abogados/index.html", "dist/en-us/lawyers.html", "dist/fr-fr/avocats.html",
    "dist/he-il/lawyers.html", "dist/guia/index.html"
)) {
    if (-not (Test-Path $req)) { throw "Falta artefacto obligatorio en dist/: $req" }
}
$sumLines = Get-Content "dist/SHA256SUMS.txt" | Where-Object { $_.Trim() -ne "" }
foreach ($line in $sumLines) {
    $parts = $line -split '\s{2,}', 2
    if ($parts.Count -ne 2) { throw "Formato inválido en SHA256SUMS.txt: $line" }
    $actual = (Get-FileHash (Join-Path "dist" $parts[1]) -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($actual -ne $parts[0].ToLowerInvariant()) { throw "Checksum SHA256SUMS.txt no coincide en $($parts[1])" }
}
$headersContent = Get-Content "dist/_headers" -Raw
if (-not ($headersContent -match "connect-src 'none'")) { throw "Falta connect-src 'none' en dist/_headers." }
$htmlContent = Get-Content "dist/index.html" -Raw
if (-not ($htmlContent -match 'Content-Security-Policy' -and $htmlContent -match "connect-src 'none'")) {
    throw "Falta CSP connect-src 'none' en dist/index.html."
}
node -e "const {execFileSync}=require('child_process'),fs=require('fs'); const bad=new RegExp('('+'523'+'31|duran'+'go|file:///c'+':|C:\\\\\\\\Use'+'rs\\\\\\\\)','i'); for(const f of execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0').filter(Boolean)){ if(fs.existsSync(f) && bad.test(fs.readFileSync(f,'utf8'))){ console.error('OPSEC_LEAK='+f); process.exit(1);} } console.log('OPSEC_TRACKED_OK');"
if ($LASTEXITCODE -ne 0) { throw "Fuga OPSEC detectada en archivos rastreados por Git." }
Write-Host "✅ Artefactos dist/ listos y repo rastreado libre de fugas OPSEC." -ForegroundColor Green

if ($DryRun) {
    Write-Host "`n🎉 PRE-FLIGHT COMPLETADO EXITOSAMENTE (MODO DRY-RUN)." -ForegroundColor Green
    exit 0
}

Write-Host "`nEmpujando rama main hacia GitHub Pages (.github/workflows/deploy_pages.yml)..." -ForegroundColor Yellow
git push origin main
if ($LASTEXITCODE -ne 0) { throw "Fallo en git push origin main." }
if (Get-Command gh -ErrorAction SilentlyContinue) {
    Write-Host "⏳ Esperando workflow deploy_pages.yml vía gh run watch..." -ForegroundColor Cyan
    Start-Sleep -Seconds 4
    $headSha = (git rev-parse HEAD).Trim()
    $runId = gh run list --branch main --workflow deploy_pages.yml --commit $headSha --limit 1 --json databaseId --jq '.[0].databaseId'
    if (-not $runId) {
        Start-Sleep -Seconds 4
        $runId = gh run list --branch main --workflow deploy_pages.yml --limit 1 --json databaseId --jq '.[0].databaseId'
    }
    if ($runId) { gh run watch $runId --exit-status }
}
Write-Host "🎉 Push completado. Verificando rutas vivas en https://beynora.github.io/ ..." -ForegroundColor Green
foreach ($route in @(
    "https://beynora.github.io/",
    "https://beynora.github.io/en-us/",
    "https://beynora.github.io/fr-fr/",
    "https://beynora.github.io/he-il/",
    "https://beynora.github.io/abogados/",
    "https://beynora.github.io/guia/",
    "https://beynora.github.io/SHA256SUMS.txt"
)) {
    try {
        $resp = Invoke-WebRequest -Uri $route -Method Head -UseBasicParsing -TimeoutSec 15
        Write-Host ("   LIVE HTTP {0} -> {1}" -f $resp.StatusCode, $route) -ForegroundColor Cyan
    } catch {
        Write-Warning "No se pudo consultar $route inmediatamente: $($_.Exception.Message)"
    }
}
} finally {
    Pop-Location
}
