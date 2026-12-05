<#
.SYNOPSIS
    Pipeline soberano pre-flight y despliegue para Beynora v1.0.0 (Multi-Quine + RTL Nativo).
    Construye Vite + Multi-Quine Rust (--lang all), audita presupuesto (<=80 KB raw / <=27 KB gzip, <=350 DOM, Cero-Red/CSP, P5),
    ejecuta pruebas Rust + Paridad + Legibilidad + E2E Edge Headless y publica en GitHub Pages.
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

Write-Host "`n🛡️  INICIANDO PIPELINE SOBERANO: BEYNORA v1.0.0 (lang=$Lang)" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

Write-Host "`n[Paso 1/6] Compilando WebApp modular con Vite..." -ForegroundColor Yellow
npm run build
if ($LASTEXITCODE -ne 0) { throw "Fallo en npm run build." }
Write-Host "✅ Bundle dist_webapp generado." -ForegroundColor Green

Write-Host "`n[Paso 2/6] Compilando y auditando Multi-Quine HTML (<=80 KB raw, C=0 bits, P5)..." -ForegroundColor Yellow
cargo run --package beynora-core -j 1 -- --build-quine --lang $Lang --audit-budget
if ($LASTEXITCODE -ne 0) { throw "Fallo al compilar o auditar los Quines HTML." }

Write-Host "`n[Paso 3/6] Auditando peso Gzip Optimal (<=27,000 B) en cada Quine emitido..." -ForegroundColor Yellow
node -e "const fs=require('fs'),z=require('zlib'); const targets=['dist/index.html','dist/beynora.html','dist/es-mx/index.html','dist/en-us/index.html','dist/fr-fr/index.html','dist/he-il/index.html']; for(const p of targets){ if(!fs.existsSync(p)) throw new Error('Falta '+p); const b=fs.readFileSync(p), g=z.gzipSync(b,{level:9}).length; console.log('   ',p.padEnd(28),b.length,'B raw |',g,'B gz'); if(g>27000) throw new Error('Gzip excede 27000 B en '+p+': '+g); }"
if ($LASTEXITCODE -ne 0) { throw "Presupuesto gzip superado." }

Write-Host "`n[Paso 4/6] Ejecutando suite Rust (unit + Golden Suite)..." -ForegroundColor Yellow
cargo test --package beynora-core -j 1 -- --test-threads=1
if ($LASTEXITCODE -ne 0) { throw "Fallo en cargo test." }
Write-Host "✅ Suite Rust superada." -ForegroundColor Green

Write-Host "`n[Paso 5/6] Ejecutando pruebas JS, Legibilidad y E2E Edge Headless Multi-Quine..." -ForegroundColor Yellow
npm test
if ($LASTEXITCODE -ne 0) { throw "Fallo en npm test / compuerta E2E." }
Write-Host "✅ Compuertas JS + E2E Headless superadas." -ForegroundColor Green

Write-Host "`n[Paso 6/6] Verificando artefactos dist/, lang_manifest.json, _headers y OPSEC..." -ForegroundColor Yellow
foreach ($req in @("dist/index.html", "dist/beynora.html", "dist/lang_manifest.json", "dist/.nojekyll", "dist/_headers")) {
    if (-not (Test-Path $req)) { throw "Falta artefacto obligatorio en dist/: $req" }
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

Write-Host "`nEmpujando rama main hacia GitHub para activar GitHub Pages (.github/workflows/deploy_pages.yml)..." -ForegroundColor Yellow
git push origin main
if ($LASTEXITCODE -ne 0) { throw "Fallo en git push origin main." }
Write-Host "🎉 Push completado. GitHub Pages publicará /, /en-us/, /fr-fr/, /he-il/ en https://beynora.github.io/" -ForegroundColor Green
} finally {
    Pop-Location
}
