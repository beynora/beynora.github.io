# 🚀 Guía Canónica de Despliegue a Costo Cero ($0.00 USD/mes): Beynora v0.9.1
## Repositorio Público GitHub + GitHub Pages (`https://beynora.github.io/`) & Modo Portable `file://`

> **Garantía Fiduciaria:** Producto sin fines de lucro ni monetización ($0.00 USD/mes de por vida).  
> **Repositorio Público Clonable:** [`https://github.com/beynora/beynora.github.io`](https://github.com/beynora/beynora.github.io)  
> **Portal Web Público:** [`https://beynora.github.io/`](https://beynora.github.io/)  
> **Salida Dual:** `dist/index.html` (para hosting web estático) y `dist/beynora.html` (idéntico, portable vía USB o correo sin servidor ni internet).

---

## 🛠️ 1. Requisitos Previos

1. Rust 2024 (`cargo 1.80+`) y Node.js 22+ (`npm install`).
2. Microsoft Edge instalado en Windows para la compuerta E2E Headless local (`tests/e2e_quine.test.js`).
3. Cuenta GitHub (`gh auth login`) con GitHub Actions / GitHub Pages habilitado en `beynora/beynora.github.io`.

---

## 📦 2. Compilación y Verificación Pre-Vuelo Local

```powershell
powershell -ExecutionPolicy Bypass -File .\deploy_beynora.ps1 -DryRun
```

El script ejecuta en secuencia única:
1. `npm run build` (Vite empaqueta módulos JS/CSS con `modulePreload: false`, `assetsInlineLimit: 0` y tree-shaking `__BEYNORA_QUINE_BUILD__`).
2. `cargo run --package beynora-core -j 1 -- --build-quine --lang es` (inyecta `profiles/*.json`, `forensic_rules.json`, `languages/<lang>/lang.toml` y `strings.json` en `window.__BEYNORA_DATA__`, incrusta `print.css` inline y escribe `dist/index.html`, `dist/beynora.html` y `dist/.nojekyll`; falla explícitamente si el idioma carece de `strings.json`).
3. `cargo run --package beynora-core -j 1 -- --audit-budget --lang es` y medición mecánica `gzip <= 27,000 B` (`<= 80,000 B` raw, `<= 350` nodos DOM reales y cero `http://`/`https://`/`fetch(`/`data:text/css`).
4. `cargo test --package beynora-core -j 1 -- --test-threads=1` (suite unitaria + Golden Suite `N=20` con 4 controles negativos).
5. `npm test` (paridad isomórfica + features S1 + compuerta E2E real en Edge Headless sobre `dist/index.html`, `file://` y PDF de 1 página Carta).
6. Comprueba `dist/index.html`, `dist/beynora.html`, `dist/.nojekyll`, `dist/_headers`, `<meta http-equiv="Content-Security-Policy">` con `connect-src 'none'` y escaneo OPSEC anti-fugas sobre `git ls-files`.

---

## 🌐 3. Despliegue Automático en GitHub Pages

Cada `git push origin main` dispara `.github/workflows/deploy_pages.yml`, que compila en `ubuntu-latest`, verifica presupuesto y pruebas, y publica `dist/` en **GitHub Pages** (`Actions` build source + `.nojekyll`).

También puedes ejecutar el pipeline completo y hacer `push` desde Windows con:
```powershell
powershell -ExecutionPolicy Bypass -File .\deploy_beynora.ps1
```

*(Nota: el repositorio publica exclusivamente en GitHub Pages vía `.github/workflows/deploy_pages.yml`, usando `dist/_headers` únicamente para pruebas HTTP E2E locales.)*

---

## 🔒 4. Blindaje CSP (`C = 0 bits`) en GitHub Pages y `file://`

Dado que GitHub Pages no procesa archivos `_headers`, el propio archivo Quine (`web/index.html` -> `dist/index.html`) incrusta directamente en `<head>`:

```html
<meta http-equiv="Content-Security-Policy" content="default-src 'self' 'unsafe-inline'; connect-src 'none'; img-src 'self' data:;">
<meta name="referrer" content="no-referrer">
```

5. **Política OPSEC Git (D-36 y D-50):** Antes de hacer commit y push en `main`, confirma identidad colectiva (`git config user.name "Betsela Core"`, `git config user.email "core@beynora.invalid"`) y fecha en `UTC`. Si se desea compactar el historial histórico en un commit único OPSEC de mantenimiento manual (no automatizado), ejecutar únicamente bajo decisión explícita del operador: `git checkout --orphan opsec-main && git commit -m "chore: snapshot OPSEC UTC" && git branch -M opsec-main main` (y `push --force` solo cuando corresponda).
