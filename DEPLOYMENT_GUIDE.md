# 🚀 Guía Canónica de Despliegue a Costo Cero ($0.00 USD/mes): Beynora v3.0.0
## Repositorio Público GitHub + GitHub Pages (`https://beynora.github.io/`) & Modo Portable Offline `file://`

> **Garantía Fiduciaria:** Producto sin fines de lucro ni monetización ($0.00 USD/mes de por vida).  
> **Repositorio Público Clonable:** [`https://github.com/beynora/beynora.github.io`](https://github.com/beynora/beynora.github.io)  
> **Portal Web Activo:** [`https://beynora.github.io/`](https://beynora.github.io/) (`/es-mx/`, `/en-us/`, `/fr-fr/`, `/he-il/`)  
> **Salida Portable Dual:** `dist/index.html` / `dist/beynora.html` y `dist/<slug>/index.html` (autocontenidos, ejecutables vía USB o archivo local `file://` sin servidor ni internet).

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
2. `cargo run --package beynora-core -j 1 -- --build-quine --lang all --audit-budget` (compila los 4 Quines `es-mx`, `en-us`, `fr-fr`, `he-il` inyectando `guide.json`, `strings.json`, `presets.json`, `profiles/*.json` y `forensic_rules.json` en `window.__BEYNORA_DATA__`; valida `audit_html_invariants`, `audit_jurisdiction_anti_leak`, `audit_paper_geometry_anti_letter` y `audit_multilingual_invariants`, generando además `dist/lang_manifest.json` y `dist/build_manifest.json`).
3. Medición mecánica de presupuesto en todos los Quines emitidos: `<= 140,000 B` raw, `<= 40,000 B` gzip (`zlib level 9`), `<= 350` nodos DOM reales (`347–348` observados) y `C = 0 bits` (`0` `fetch()`, `0` URLs remotas, `0` mojibake).
4. `cargo test --package beynora-core -j 1 -- --test-threads=1` (`52` pruebas unitarias + `6` Golden Suite).
5. `npm test` (`22` pruebas: paridad isomórfica Rust↔JS, UI/overlays/triage/guía especialista, legibilidad ES/EN/FR + Abjad HE y E2E Edge Headless en los 4 Quines con `media: "print"`).
6. Auditoría OPSEC anti-fugas sobre `git ls-files`, además de verificación recomendada en local de `0` debris (`ortho.exe debris beynora --strict`).

---

## 🌐 3. Despliegue Automático en GitHub Pages

Cada `git push origin main` dispara [`.github/workflows/deploy_pages.yml`](.github/workflows/deploy_pages.yml), que recompila desde cero en `ubuntu-latest`, verifica presupuesto `<= 40 KB` gzip, corre las suites Rust/JS y publica `dist/` en **GitHub Pages** (`Actions` build source + `.nojekyll`).

También puedes ejecutar el pipeline completo y hacer `push` más verificación HTTP `200` en vivo desde Windows con:
```powershell
powershell -ExecutionPolicy Bypass -File .\deploy_beynora.ps1
```

*(Cloudflare Pages permanece como paso estrictamente opcional en CI/script y no se activa sin credenciales explícitas; la publicación activa principal vive en GitHub Pages y en los artefactos portables `file://`, evitando dependencia innecesaria de un proveedor Proxy/CDN adicional.)*

---

## 🔒 4. Blindaje CSP (`C = 0 bits`) y Política OPSEC Git

1. Cada Quine (`web/index.html` -> `dist/**/index.html`) incrusta directamente en `<head>`:
```html
<meta http-equiv="Content-Security-Policy" content="default-src 'self' 'unsafe-inline'; connect-src 'none'; img-src 'self' data:;">
<meta name="referrer" content="no-referrer">
```
   Para despliegue estático propio/autoalojado con soporte de cabeceras HTTP reales, el repositorio incluye [`dist/_headers`](dist/_headers).
2. **Política OPSEC Git (`D-36`, `D-87`):** Todos los commits se firman localmente con identidad colectiva `Betsela Core <core@beynora.invalid>` y timestamp en `UTC` (`GIT_AUTHOR_DATE` / `GIT_COMMITTER_DATE`), sin rutas personales ni metadatos locales en archivos rastreados.
