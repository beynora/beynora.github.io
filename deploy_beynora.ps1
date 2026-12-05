<#
.SYNOPSIS
    Pipeline soberano pre-flight y despliegue para Beynora v3.0.0 (Universal + Multi-Quine Dual MX/INTL + RTL Nativo).
    Construye Vite dual (dist_webapp_mx/ + dist_webapp_intl/) + Multi-Quine Rust (--lang all), audita presupuesto
    (<=140 KB raw / <=40 KB gzip, <=350 DOM, Cero-Red/CSP, P5), ejecuta pruebas Rust + Paridad + Legibilidad + E2E Edge Headless
    y publica en Cloudflare Pages (primario) + GitHub Pages (espejo) con verificación HTTP en vivo.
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

Write-Host "`n🛡️  INICIANDO PIPELINE SOBERANO: BEYNORA v3.0.0 (lang=$Lang)" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

Write-Host "`n[Paso 1/6] Compilando WebApp dual MX/INTL con Vite..." -ForegroundColor Yellow
npm run build
if ($LASTEXITCODE -ne 0) { throw "Fallo en npm run build." }
Write-Host "✅ Bundles dist_webapp_mx/ y dist_webapp_intl/ generados." -ForegroundColor Green

Write-Host "`n[Paso 2/6] Compilando y auditando Multi-Quine HTML (<=140 KB raw, C=0 bits, P5)..." -ForegroundColor Yellow
cargo run --package beynora-core -j 1 -- --build-quine --lang $Lang --audit-budget
if ($LASTEXITCODE -ne 0) { throw "Fallo al compilar o auditar los Quines HTML." }

Write-Host "`n[Paso 3/6] Auditando peso Gzip Optimal (<=40,000 B) en cada Quine emitido..." -ForegroundColor Yellow
node -e "const fs=require('fs'),z=require('zlib'); const targets=['dist/index.html','dist/beynora.html','dist/es-mx/index.html','dist/en-us/index.html','dist/fr-fr/index.html','dist/he-il/index.html']; for(const p of targets){ if(!fs.existsSync(p)) throw new Error('Falta '+p); const b=fs.readFileSync(p), g=z.gzipSync(b,{level:9}).length; console.log('   ',p.padEnd(28),b.length,'B raw |',g,'B gz'); if(b.length>140000||g>40000) throw new Error('Presupuesto excedido en '+p+': '+b.length+' raw / '+g+' gz'); }"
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

if (Get-Command wrangler -ErrorAction SilentlyContinue) {
    Write-Host "`nDesplegando dist/ en Cloudflare Pages (hosting primario con _headers reales)..." -ForegroundColor Yellow
    wrangler pages deploy dist --project-name beynora
    if ($LASTEXITCODE -ne 0) { Write-Warning "wrangler pages deploy no completado; valida autenticación Cloudflare." }
} else {
    Write-Host "`nℹ️ wrangler CLI no instalado: publica dist/ vía Cloudflare Pages (con _headers reales) o configura CLOUDFLARE_API_TOKEN en CI." -ForegroundColor DarkYellow
}

Write-Host "`nEmpujando rama main hacia GitHub para actualizar espejo GitHub Pages (.github/workflows/deploy_pages.yml)..." -ForegroundColor Yellow
git push origin main
if ($LASTEXITCODE -ne 0) { throw "Fallo en git push origin main." }
Write-Host "🎉 Push completado. Verificando rutas vivas en https://beynora.github.io/ ..." -ForegroundColor Green
foreach ($route in @("https://beynora.github.io/", "https://beynora.github.io/en-us/", "https://beynora.github.io/fr-fr/", "https://beynora.github.io/he-il/")) {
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
