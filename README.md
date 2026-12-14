# Beynora — Documentación Factual Soberana y Resguardo Probatorio (v5.0.0)
## Suite Local-First Universal + Country Overlays LTR/RTL (`es-MX`, `en-US`, `fr-FR`, `he-IL`) — `$0.00/mes`, `C = 0 bits`

> **Estado del Proyecto:** **Sistema 1 v5.0.0 (`ProfileCapabilities` SSOT en `profile.rs`, flujo lineal de 4 pasos en `Mi Cédula` + superficie dedicada `Entrega` + `Verificar` en ancho completo, `Lista (X/4)` derivada 1:1 del DAG + tri-estado Popperiano, Linter inline con diff por palabras y restauración en 1 clic, Paso 3 desanidado *Decision-First* con `public_oic` `GUIDANCE_ONLY`, Verificador 1:1 `facts_digest` SHA-256 + batch/relato exacto + CLI, `#portableGuideModal` autocontenido para USB `file://`, Apple HIG con SVGs monocromos y tipografía legible en pantalla `>= 12px` sin `transform: scale`, presupuesto RFC 6928 `<= 95 KB` gz / `<= 280 KB` raw, `5` Satélites + `SHA256SUMS.txt`)**  
> **Especificación Operativa Vigente:** [`SPEC_S1.md`](SPEC_S1.md) (ver también [`PROTOCOLO_PILOTO_5_USUARIOS.md`](PROTOCOLO_PILOTO_5_USUARIOS.md) y compuerta post-release en [`PILOTO_N5_BITACORA.md`](PILOTO_N5_BITACORA.md))  
> **Hosting Soberano & Modo Portable:** GitHub Pages ([`https://beynora.github.io/`](https://beynora.github.io/), [`/es-mx/`](https://beynora.github.io/es-mx/), [`/en-us/`](https://beynora.github.io/en-us/), [`/fr-fr/`](https://beynora.github.io/fr-fr/), [`/he-il/`](https://beynora.github.io/he-il/)) + Satélites estáticos ([`/abogados/`](https://beynora.github.io/abogados/), [`/guia/`](https://beynora.github.io/guia/), [`/SHA256SUMS.txt`](https://beynora.github.io/SHA256SUMS.txt)) + Modo Portable Offline `file://` (`beynora.html` con `#portableGuideModal` autocontenido), con CSP `connect-src 'none'` embebida en `<head>` (y `dist/_headers` para autoalojamiento estático propio):
> · Manifiesto Estático Multi-Quine: [`/lang_manifest.json`](https://beynora.github.io/lang_manifest.json) | [`/build_manifest.json`](https://beynora.github.io/build_manifest.json)  
> **Repositorio Clonable:** `git clone https://github.com/beynora/beynora.github.io.git`  
> **Costo de Reposo y Monetización:** **Sin fines de lucro · \$0.00 USD/mes de por vida** (`dist/index.html` y `dist/beynora.html`)  
> **Invarianza de Red:** **$C = 0\text{ bits}$** (CSP `connect-src 'none'`, `0` `fetch()`, `0` `data:text/css`, anti-`iframe`)  
> **Presupuesto de Silicio:** **$\le 280\text{ KB}$ raw / $\le 95\text{ KB}$ gzip (`zlib level 9` RFC 6928)**, **`<= 150` nodos DOM Inicio / `<= 550` Mi Cédula 1–4 / `<= 200` Verificar**, compatible `file://` y móvil `<= 360px` (`N = 3` targets cabecera + `<= 44px` franja consolidada), targets `>= 48px` Fitts, AAA `>= 7.0:1`  
> **Salida Material:** **Exactamente 1 Hoja Carta o A4 física** (`215.9 × 279.4 mm` / `210 × 297 mm`, QR texto plano verificable offline + recuadro de acuse `50 × 40 mm`)  

---

## 1. Propósito y Alcance Verificado (v5.0.0)

Beynora interrumpe la conversión de la hostilidad laboral o escolar en daño material irreparable desde una **entrada limpia de tarjetas contextuales + barra secundaria (`Redactar`, `Ver ejemplo`, `Verificar recibo`)** proyectada de forma declarativa en `#appMountRoot` (`web/js/view_model.js`, `web/js/views/cedula_surface.js`, `web/js/views/delivery_surface.js` y `web/js/views/verify_surface.js` con atajos de Sigilo intencionales `Alt+H` / `Ctrl+Shift+H`), separando por completo **Mi Cédula (Pasos 1–4)** de **Entrega (`delivery_surface.js`)** y **Verificar (ancho completo)** con estado `BLANK` honesto (sin encabezado/pie prematuro, sin cálculos ficticios ni QR artificiales) para emitir en $< 3\text{ minutos}$ una **Cédula Formal de Preservación Probatoria** en exactamente **1 hoja física (`Letter` o `A4`)**:
1. **Personalidad Jurídica, Menú `#caseMenuPopover` y Ergonomía Móvil (`<= 360px`):** Cabecera fija `<= 56px` con `N = 3` botones (`← Inicio`, `Ocultar`, `Caso`), selector `#selectJurisdiction` en Paso 1, `#caseMenuPopover` con idioma con confirmación, Guía USB `#portableGuideModal` (incluyendo `SHA256SUMS.txt`) y reinicio completo `#btnPanicFull`, selector rápido `#prePrintPaperSeg` en `#prePrintModal` sincronizado con `#ppItemPaper`, botones `>= 48px` Fitts AAA, `0` colisiones en `360×740`, etiqueta polimórfica `#lblRfc` para grado escolar y telemetría agregada local sin PII de canal.
2. **Tipificación LIPT-5D (45 Laboral / 18 Escolar K-12), Popper Tri-Estado y Linter en U Invertida:** Descubrimiento dinámico de perfiles/presets desde `__BEYNORA_DATA__`, botones tri-estado *Sí / No* en las 4 preguntas Popperianas sincronizados `1:1` con `Node0..Node4` del DAG (`Lista X/4`), triage jerárquico con `universal_guidance` nativo sin siglas rotas, píldora inline calma bajo `#inputHechos` con diff léxico por palabras y restauración en 1 clic, y Paso 3 *Decision-First* desanidado con `umaDailyCents`/`umaYear` SSOT y `tax_mode: GUIDANCE_ONLY` en `public_oic`.
3. **Proyección Sin Pérdidas y Paridad 100% Backend ↔ UI:** Contrato `ProfileCapabilities` único promovido en `profile.rs` y proyectado como JSON nombrado desde `projection.rs`, `applyJurisdictionChange()` atómico acoplado al DAG, aviso OPSEC en `#prePrintModal`, guía especialista contextual en Paso 4 y en la superficie `Entrega`, tipografía fluida `>= 12px` en pantalla (`9pt`/`8pt` en impresión) y cierre automático limpio del feedback.
4. **Verificador Simétrico Aislado (1:1 con `crypto.rs`) + Portabilidad USB `file://`:** `verify_controller.js` y `verify_panel_ui.js` verifican lotes multi-archivo con drag & drop, comparan relato exacto pegado contra el recibo, generan comando CLI `--verify-receipt`, traducen enums (`domain_labels.js`) y exponen guía autocontenida `#portableGuideModal` en `file://` con `0` enlaces `404`.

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
