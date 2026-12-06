# 🛡️ Beynora — Documentación Factual Soberana y Resguardo Probatorio (v3.3.0)
## Suite Local-First Universal + Country Overlays LTR/RTL (`es-MX`, `en-US`, `fr-FR`, `he-IL`) — `$0.00/mes`, `C = 0 bits`

> **Estado del Proyecto:** ✅ **Sistema 1 v3.3.0 (Espacio de Trabajo Centrado en el Documento, Entrada 3 Intenciones `Cowan <= 4.5`, Verificador Simétrico Aislado 15+ Campos, Proyección Sin Pérdidas, Presupuesto RFC 6928 `<= 55 KB` gz, Apple HIG `#caseMenuPopover` SSOT, Móvil `360×740` Scrollable, `5` Satélites HIG + `SHA256SUMS.txt`)**  
> **Especificación Operativa Vigente:** [`SPEC_S1.md`](SPEC_S1.md) (ver también [`PROTOCOLO_PILOTO_5_USUARIOS.md`](PROTOCOLO_PILOTO_5_USUARIOS.md) y compuerta post-release en [`PILOTO_N5_BITACORA.md`](PILOTO_N5_BITACORA.md))  
> **Hosting Soberano & Modo Portable:** GitHub Pages ([`https://beynora.github.io/`](https://beynora.github.io/), [`/es-mx/`](https://beynora.github.io/es-mx/), [`/en-us/`](https://beynora.github.io/en-us/), [`/fr-fr/`](https://beynora.github.io/fr-fr/), [`/he-il/`](https://beynora.github.io/he-il/)) + Satélites estáticos ([`/abogados/`](https://beynora.github.io/abogados/), [`/guia/`](https://beynora.github.io/guia/), [`/SHA256SUMS.txt`](https://beynora.github.io/SHA256SUMS.txt)) + Modo Portable Offline `file://` (`beynora.html`), con CSP `connect-src 'none'` embebida en `<head>` (y `dist/_headers` para autoalojamiento estático propio sin dependencia de Cloudflare Pages ni de terceros):
> · Manifiesto Estático Multi-Quine: [`/lang_manifest.json`](https://beynora.github.io/lang_manifest.json) | [`/build_manifest.json`](https://beynora.github.io/build_manifest.json)  
> **Repositorio Clonable:** `git clone https://github.com/beynora/beynora.github.io.git`  
> **Costo de Reposo y Monetización:** **Sin fines de lucro · \$0.00 USD/mes de por vida** (`dist/index.html` y `dist/beynora.html`)  
> **Invarianza de Red:** **$C = 0\text{ bits}$** (CSP `connect-src 'none'`, `0` `fetch()`, `0` `data:text/css`, anti-`iframe`)  
> **Presupuesto de Silicio:** **$\le 190\text{ KB}$ raw / $\le 55\text{ KB}$ gzip (`zlib level 9` RFC 6928)**, $\le 420$ nodos DOM en `<body>`, compatible `file://` y móvil `<= 360px`, targets `>= 48px` Fitts, AAA `>= 7.0:1`  
> **Salida Material:** **Exactamente 1 Hoja Carta física** (`215.9 × 279.4 mm`, QR texto plano verificable offline + recuadro de acuse `50 × 40 mm`)  

---

## 🏛️ 1. Propósito y Alcance Verificado (v3.3.0)

Beynora interrumpe la conversión de la hostilidad laboral o escolar en daño material irreparable desde una **entrada limpia de 3 intenciones (`Redactar`, `Ver ejemplo`, `Verificar recibo`)** que desemboca en un espacio de trabajo centrado en el documento (`Preparar` 4 Pasos, `Ventanilla` 45s y `Verificar` forense simétrico) con estado `BLANK` honesto (sin cálculos ficticios ni QR artificiales) para emitir en $< 3\text{ minutos}$ una **Cédula Formal de Preservación Probatoria** en exactamente **1 hoja física (`Letter` o `A4`, seleccionable en cualquier jurisdicción y modo)**:
1. **Personalidad Jurídica, Menú `#caseMenuPopover` y Pliegue Móvil (`<= 360px`):** Controles compactados dentro del popover `#caseMenuPopover` (`#btnCaseMenu`: idioma, país/marco, conmutador de papel `Letter`/`A4` siempre visible y habilitado, acceso único a `guia/` y `SHA256SUMS.txt`, más zona destructiva `#btnPanic` aislada), botones `>= 48px` Fitts AAA (`>= 7.0:1`), etiqueta polimórfica `#lblRfc` para grado escolar K-12, Ventanilla/Verificar móviles con scroll completo y botones de crisis 45s arriba.
2. **Tipificación LIPT-5D (45 Laboral / 18 Escolar K-12) + Triage Jerárquico:** Conductas observables diferenciadas para trabajo y escuela K-12 (`CONDUCTAS DOCUMENTADAS:` + cláusula `"Resguardo Inmediato sin Estigma"` en hoja escolar), bloque unificado Paso 2 con **Triage de Emergencia Física 911 arriba (`d=1`)**, ajustes Anti-DARVO y Red Flags colapsables con chip reversible (`Reactivar ajuste`), y cero jerga inglesa en español.
3. **Proyección Sin Pérdidas y Telemetría Sin Pseudorreplicación:** `projection.rs` exporta `statutory_article`, `exempt_umas_per_year`, `tax_mode` y `rehire_clause_text` sin mermas; `tax_calculator.js` lee UMAs exentas dinámicamente; `desk_controller.js` envía `subGate` y `canal` y excluye casos ejemplo (`isDemoCase`) de las métricas reales.
4. **Verificador Simétrico Aislado (Modo 3) + Handoff + Satélites HIG:** `verify_panel_ui.js` reconstruye los `15+` campos verificados de `beynora.receipt.v2`/`v3` y estado `1:1` de `attached_files[]` totalmente aislado de Modo 1; Guía Especialista en destino único (`#deskRightPane`), resumen copiable para abogado, `5` satélites estáticos `0`-JS en grilla simétrica + `dist/SHA256SUMS.txt` y verificación por terminal `cargo run ... --verify-receipt`.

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
