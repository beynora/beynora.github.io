# 🛡️ Beynora — Documentación Factual Soberana y Resguardo Probatorio (v3.4.1)
## Suite Local-First Universal + Country Overlays LTR/RTL (`es-MX`, `en-US`, `fr-FR`, `he-IL`) — `$0.00/mes`, `C = 0 bits`

> **Estado del Proyecto:** ✅ **Sistema 1 v3.4.1 (Proyección Declarativa Single-Writer `view_model.js`, Montaje Reactivo en `#appMountRoot`, Dominio Compartido `domain_labels.js`, `#mobileModeDock` Fitts `>=48px` con `0` solapamientos `360×740`, Barra Paso Único + Paso 3 `Decision-First` `#step3CalcDrawer`, `tax_mode` en capacidades, Sigilo `Alt+H`/`Ctrl+Shift+H`, RFC 6928 `54,669 B` gz, `110` Nodos Estáticos, `5` Satélites HIG + `SHA256SUMS.txt`)**  
> **Especificación Operativa Vigente:** [`SPEC_S1.md`](SPEC_S1.md) (ver también [`PROTOCOLO_PILOTO_5_USUARIOS.md`](PROTOCOLO_PILOTO_5_USUARIOS.md) y compuerta post-release en [`PILOTO_N5_BITACORA.md`](PILOTO_N5_BITACORA.md))  
> **Hosting Soberano & Modo Portable:** GitHub Pages ([`https://beynora.github.io/`](https://beynora.github.io/), [`/es-mx/`](https://beynora.github.io/es-mx/), [`/en-us/`](https://beynora.github.io/en-us/), [`/fr-fr/`](https://beynora.github.io/fr-fr/), [`/he-il/`](https://beynora.github.io/he-il/)) + Satélites estáticos ([`/abogados/`](https://beynora.github.io/abogados/), [`/guia/`](https://beynora.github.io/guia/), [`/SHA256SUMS.txt`](https://beynora.github.io/SHA256SUMS.txt)) + Modo Portable Offline `file://` (`beynora.html`), con CSP `connect-src 'none'` embebida en `<head>` (y `dist/_headers` para autoalojamiento estático propio sin dependencia de Cloudflare Pages ni de terceros):
> · Manifiesto Estático Multi-Quine: [`/lang_manifest.json`](https://beynora.github.io/lang_manifest.json) | [`/build_manifest.json`](https://beynora.github.io/build_manifest.json)  
> **Repositorio Clonable:** `git clone https://github.com/beynora/beynora.github.io.git`  
> **Costo de Reposo y Monetización:** **Sin fines de lucro · \$0.00 USD/mes de por vida** (`dist/index.html` y `dist/beynora.html`)  
> **Invarianza de Red:** **$C = 0\text{ bits}$** (CSP `connect-src 'none'`, `0` `fetch()`, `0` `data:text/css`, anti-`iframe`)  
> **Presupuesto de Silicio:** **$\le 190\text{ KB}$ raw / $\le 55\text{ KB}$ gzip (`zlib level 9` RFC 6928; medido `54,669 B` gz en `es-mx`)**, **`110–111` nodos DOM estáticos en cascarón (`<= 150` vivos Inicio / `<= 380` Preparar / `<= 260` Ventanilla / `<= 200` Verificar)**, compatible `file://` y móvil `<= 360px`, targets `>= 48px` Fitts, AAA `>= 7.0:1`  
> **Salida Material:** **Exactamente 1 Hoja Carta física** (`215.9 × 279.4 mm`, QR texto plano verificable offline + recuadro de acuse `50 × 40 mm`)  

---

## 🏛️ 1. Propósito y Alcance Verificado (v3.4.1)

Beynora interrumpe la conversión de la hostilidad laboral o escolar en daño material irreparable desde una **entrada limpia de 3 intenciones (`Redactar`, `Ver ejemplo`, `Verificar recibo`)** proyectada de forma declarativa en `#appMountRoot` (`web/js/view_model.js`, tabla Harel plana + `preserveFocusAndSelection` y atajos de Sigilo intencionales `Alt+H` / `Ctrl+Shift+H` sin captura accidental de `Esc`) que desemboca en un espacio de trabajo centrado en el documento (`Preparar` 4 Pasos, `Ventanilla` 45s y `Verificar` forense simétrico) con estado `BLANK` honesto (sin cálculos ficticios ni QR artificiales) para emitir en $< 3\text{ minutos}$ una **Cédula Formal de Preservación Probatoria** en exactamente **1 hoja física (`Letter` o `A4`, seleccionable en cualquier jurisdicción y modo)**:
1. **Personalidad Jurídica, Menú `#caseMenuPopover` y Dock Móvil (`<= 360px`):** Cabecera fija `<= 56px` con máximo `3` botones y dock inferior `#mobileModeDock` exclusivo de móvil, `#caseMenuPopover` seccionado en grupos limpios (`#btnCaseMenu`: idioma con confirmación anti-pérdida de RAM, país/marco, guía portable y `SHA256SUMS.txt`, más zona destructiva `#btnPanic` aislada), `#selectPaperSize` integrado antes de imprimir en `#prePrintModal`, botones `>= 48px` Fitts AAA (`>= 7.0:1`), `0` colisiones en `360×740`, etiqueta polimórfica `#lblRfc` para grado escolar K-12, Ventanilla/Verificar móviles con scroll completo y acciones 45s arriba.
2. **Tipificación LIPT-5D (45 Laboral / 18 Escolar K-12) + Triage Jerárquico:** Conductas dinámicas (`N` ámbitos y `N` sub-compuertas), Paso 2 jerárquico con `#dateAlertBox` arriba, **Triage 911 arriba (`d=1`)**, Linter/Red Flags unificados sin pill redundante, `#linterUndoChipWrap` traducido en español humano (`domain_labels.js`) y Paso 3 `Decision-First` con desglose ISR Art. 93/95/96 bajo demanda (`#taxDetailDrawer`).
3. **Proyección Sin Pérdidas y Paridad 100% Backend ↔ UI:** `jurisdiction_resolver.js` lee `tax_mode` (`g[11]`), `app.js` resincroniza atómicamente `applyJurisdictionChange()` y acopla `subGate` al Nodo 3 del DAG, `sheet_renderer.js` respeta moneda (`unitLocalCurrency`), y `desk_controller.js` / `desk_ui.js` exponen columna `Canal`, filtran `isDemoCase` y deshabilitan `#btnSubmitFeedback` en demos.
4. **Verificador Simétrico Aislado (Modo 3) + Handoff + Satélites HIG:** `verify_panel_ui.js` traduce enums (`classification`, `schema`, `sub_gate`, `lipt_markers`) vía `domain_labels.js`, reconstruye `15+` campos verificados de `beynora.receipt.v2`/`v3` y estado `1:1` de `attached_files[]` totalmente aislado de Modo 1 (`verifySealReadyForFile` cuando hay hash pegado), `5` satélites estáticos `0`-JS en grilla 2 columnas simétrica + `dist/SHA256SUMS.txt` y verificación por terminal `cargo run ... --verify-receipt`.

*(Política OPSEC Git en este repositorio: commits firmados localmente con identidad colectiva `Betsela Core <core@beynora.invalid>` en `UTC`, más compuerta automática pre-build/CI anti-fugas sobre archivos rastreados.)*

---

## 🏗️ 2. Arquitectura Modular del Repositorio (`beynora/`)

```text
beynora/
├── Cargo.toml                          # Workspace Rust 2024
├── package.json                        # Vite + Node test runner (isomorphic, features, E2E Edge)
├── vite.config.js                      # Build dual MX/INTL (__BEYNORA_MX_TAX__), assetsInlineLimit: 0
├── deploy_beynora.ps1                  # Pre-flight unificado, verificación SHA256SUMS + publicación soberana GitHub Pages
├── .github/workflows/deploy_pages.yml  # CI/CD Ubuntu: rebuild limpio + 5 satélites + SHA256SUMS -> GitHub Pages
├── SPEC_S1.md & PROTOCOLO_PILOTO_5_USUARIOS.md & PILOTO_N5_BITACORA.md & DEPLOYMENT_GUIDE.md
├── crates/beynora-core/src/            # Oráculo Art. 96 (2026), Tuplas projection.rs, Satélites + SHA256SUMS, audit.rs v3.1
├── profiles/                           # SSOT MX base (45 laboral / 18 K-12) + stubs Fase 2 congelados ($WIP=1)
├── languages/{es,en-us,fr-fr,he-il}/   # Paquetes LTR/RTL: lang.toml + strings.json + presets.json + guide.json + LEGAL_REVIEW_CHECKLIST.md
├── web/                                # UI Apple HIG >=48px, #caseMenuPopover, #btnCopyLawyerSummary, BiDi .ltr-iso
├── quarantine/s2_s3/                   # Módulos diferidos de Sistemas 2 y 3 (fuera del bundle S1)
├── tests/                              # Golden Suite Rust, paridad Rust<->JS, legibilidad ES/EN/FR/HE, 5 Arquetipos EMET Tier 2 y E2E 4 Quines
└── dist/                               # Solo _headers rastreado en Git; Quines, 5 satélites HTML y SHA256SUMS.txt generados en build
```

---

## ⚡ 3. Comandos de Verificación y Compilación

```powershell
# 1. Compilar frontend modular + Quine HTML + auditar presupuesto/DOM/CSP + tests Rust + JS + E2E Edge
powershell -ExecutionPolicy Bypass -File .\deploy_beynora.ps1 -DryRun

# 2. Pruebas Rust (en serie para host 8 GB RAM)
cargo test --package beynora-core -j 1 -- --test-threads=1

# 3. Pruebas JS + Compuerta E2E Dual 4-Quine Edge Headless + Legibilidad ES/EN/FR/HE
npm test

# 4. Verificar un recibo JSON descargado (offline CLI Rust)
cargo run --package beynora-core -- --verify-receipt ruta/al/recibo.json
```
