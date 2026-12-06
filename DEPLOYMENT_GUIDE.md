# 🚀 Guía Canónica de Despliegue a Costo Cero ($0.00 USD/mes): Beynora v4.0.0
## Repositorio Público GitHub + GitHub Pages (`https://beynora.github.io/`) & Espejos Soberanos (`beynora.html` + `SHA256SUMS.txt`)

> **Garantía Fiduciaria:** Producto sin fines de lucro ni monetización ($0.00 USD/mes de por vida).  
> **Repositorio Público Clonable:** [`https://github.com/beynora/beynora.github.io`](https://github.com/beynora/beynora.github.io)  
> **Portal Web Activo:** [`https://beynora.github.io/`](https://beynora.github.io/) (`/es-mx/`, `/en-us/`, `/fr-fr/`, `/he-il/`, `/abogados/`, `/guia/`, `/SHA256SUMS.txt`)  
> **Salida Portable Dual:** `dist/index.html` / `dist/beynora.html`, `dist/<slug>/index.html` y 5 satélites HTML sin JS verificables contra `dist/SHA256SUMS.txt`.

---

## 🛠️ 1. Requisitos Previos

1. Rust 2024 (`cargo 1.80+`) y Node.js 22+ (`npm install`).
2. Microsoft Edge instalado en Windows para la compuerta E2E Headless local (`tests/e2e_quine.test.js`).
3. Cuenta GitHub (`gh auth login`) con GitHub Actions / GitHub Pages habilitado en `beynora/beynora.github.io`. *(Opcional: cualquier hosting estático propio puede servir `dist/` junto con `dist/_headers` sin depender de proveedores CDN externos).*

---

## 📦 2. Compilación y Verificación Pre-Vuelo Local

```powershell
powershell -ExecutionPolicy Bypass -File .\deploy_beynora.ps1 -DryRun
```

El script ejecuta en secuencia única:
1. `npm run build` (Vite dual `--mode mx` y `--mode intl` hacia `dist_webapp_mx/` y `dist_webapp_intl/`, podando tablas Art. 96 SAT fuera de `es-mx` y tablas dev `__BEYNORA_QUINE_BUILD__`).
2. `cargo run --package beynora-core -j 1 -- --build-quine --lang all --audit-budget` (compila los 4 Quines `es-mx`, `en-us`, `fr-fr`, `he-il` + 5 satélites HTML `<= 12 KB` sin JS + `dist/SHA256SUMS.txt`; valida `audit_html_invariants`, `audit_jurisdiction_anti_leak`, `audit_paper_geometry_anti_letter` y `audit_multilingual_invariants`, generando además `dist/lang_manifest.json` y `dist/build_manifest.json`).
3. Medición mecánica de presupuesto en todos los Quines emitidos: `<= 280,000 B` raw, `<= 95,000 B` gzip (`zlib level 9`), `<= 420` nodos DOM estáticos, `C = 0 bits` y verificación 1:1 de todos los hashes listados en `dist/SHA256SUMS.txt`.
4. `cargo test --package beynora-core -j 1 -- --test-threads=1` (pruebas unitarias + Golden Suite).
5. `npm test` (paridad isomórfica Rust↔JS, UI/overlays/triage/resumen abogado, legibilidad ES/EN/FR + Abjad HE, E2E Edge Headless en los 4 Quines y simulación EMET Tier 2 de los 5 arquetipos en `tests/archetypes_simulation.test.js`).
6. Auditoría OPSEC anti-fugas sobre `git ls-files`, además de verificación recomendada en local de `0` debris (`ortho.exe debris beynora --strict`).

---

## 🌐 3. Despliegue Automático en GitHub Pages

Cada `git push origin main` dispara [`.github/workflows/deploy_pages.yml`](.github/workflows/deploy_pages.yml), que recompila desde cero en `ubuntu-latest`, verifica presupuesto `<= 95 KB` gzip / `<= 280 KB` raw, corre las suites Rust/JS y publica `dist/` en **GitHub Pages** (`Actions` build source + `.nojekyll`).

También puedes ejecutar el pipeline completo y hacer `push` más verificación HTTP `200` en vivo desde Windows con:
```powershell
powershell -ExecutionPolicy Bypass -File .\deploy_beynora.ps1
```

*(La distribución soberana opera en GitHub Pages + archivo portátil `beynora.html` + `SHA256SUMS.txt` + autoalojamiento estático vía [`/guia/`](https://beynora.github.io/guia/), sin dependencia obligatoria ni paso activo hacia Cloudflare Pages).*

---

## 🔒 4. Blindaje CSP (`C = 0 bits`) y Política OPSEC Git

1. Cada Quine (`web/index.html` -> `dist/**/index.html`) incrusta directamente en `<head>`:
```html
<meta http-equiv="Content-Security-Policy" content="default-src 'self' 'unsafe-inline'; connect-src 'none'; img-src 'self' data:;">
<meta name="referrer" content="no-referrer">
```
   Para despliegue estático propio/autoalojado con soporte de cabeceras HTTP reales, el repositorio incluye [`dist/_headers`](dist/_headers).
2. **Política OPSEC Git (`D-36`, `D-87`):** Todos los commits se firman localmente con identidad colectiva `Betsela Core <core@beynora.invalid>` y timestamp en `UTC` (`GIT_AUTHOR_DATE` / `GIT_COMMITTER_DATE`), sin rutas personales ni metadatos locales en archivos rastreados.
