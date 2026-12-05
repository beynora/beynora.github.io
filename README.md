# 🛡️ Beynora — El Escudo Soberano en Piso Cero (v3.0.0)
## Suite Local-First Universal + Country Overlays LTR/RTL (`es-MX`, `en-US`, `fr-FR`, `he-IL`) — `$0.00/mes`, `C = 0 bits`

> **Estado del Proyecto:** ✅ **Sistema 1 v3.0.0 (Arquitectura Ortogonal Idioma × Jurisdicción, Guía Especialista Local, Catálogo K-12 de 18 Conductas, Triage Scoped, Paridad Backend↔UI 100%, RTL Nativo)**  
> **Especificación Operativa Vigente:** [`SPEC_S1.md`](SPEC_S1.md) (ver también [`PROTOCOLO_PILOTO_5_USUARIOS.md`](PROTOCOLO_PILOTO_5_USUARIOS.md) y compuerta post-release en [`PILOTO_N5_BITACORA.md`](PILOTO_N5_BITACORA.md))  
> **Hosting Primario & Espejo Público:** Cloudflare Pages (con `dist/_headers` HTTP reales) + Espejo GitHub Pages:  
> · Español México (`MX` / `Universal`, `Letter`/`A4`, LTR): [`https://beynora.github.io/`](https://beynora.github.io/) / [`/es-mx/`](https://beynora.github.io/es-mx/)  
> · English (`Universal` ready + `US` overlay, `A4`/`Letter`, LTR): [`/en-us/`](https://beynora.github.io/en-us/)  
> · Français (`Universal` ready + `FR` overlay, `A4`/`Letter`, LTR): [`/fr-fr/`](https://beynora.github.io/fr-fr/)  
> · עברית (`Universal` ready + `IL` overlay, `A4`/`Letter`, RTL Nativo): [`/he-il/`](https://beynora.github.io/he-il/)  
> · Manifiesto Estático Multi-Quine: [`/lang_manifest.json`](https://beynora.github.io/lang_manifest.json) | [`/build_manifest.json`](https://beynora.github.io/build_manifest.json)  
> **Repositorio Clonable:** `git clone https://github.com/beynora/beynora.github.io.git`  
> **Costo de Reposo y Monetización:** **Sin fines de lucro · \$0.00 USD/mes de por vida** (`dist/index.html` y `dist/beynora.html`)  
> **Invarianza de Red:** **$C = 0\text{ bits}$** (CSP `connect-src 'none'`, `0` `fetch()`, `0` `data:text/css`, anti-`iframe`)  
> **Presupuesto de Silicio:** **$\le 140\text{ KB}$ raw / $\le 40\text{ KB}$ gzip** (`zlib level 9`, $\le 350$ nodos DOM en `<body>`, compatible `file://` y móvil `<= 768px`, targets `>= 48px`)  
> **Salida Material:** **Exactamente 1 Hoja Carta física** (`215.9 × 279.4 mm`, QR texto plano verificable offline + recuadro de acuse `50 × 40 mm`)  

---

## 🏛️ 1. Propósito y Alcance Verificado (v3.0.0)

Beynora interrumpe la conversión de la hostilidad laboral o escolar en daño material irreparable guiando al usuario en **3 Modos (`Preparar`, `Ventanilla`, `Verificar`) y 4 Pasos (`Datos`, `Hechos`, `Acuerdo`, `Sellar`)** con inicio limpio (`BLANK`) para emitir en $< 3\text{ minutos}$ una **Cédula Formal de Preservación Probatoria** en exactamente **1 hoja física (`A4` o `Letter`, conmutador dinámico)**:
1. **Personalidad Jurídica, Sub-compuertas Polimórficas y Evidencia Local (Nodo 0):** Selectores independientes de Idioma, País/Marco (`Universal` por defecto en EN/FR/HE + Overlays nacionales MX/US/FR/IL) y Papel (`A4`/`Letter`); sub-compuertas visibles en Paso 1 con plazos procesales propios (`35d` US federal EEO, `45d` FR función pública TA, `270d` IL denunciantes, `45d` MX Art. 518 LFT, `60d` Universal); hash SHA-256 local en RAM ($\le 25\text{ MB}$) y umbral narrativo Unicode (`chars().count() >= 15`).
2. **Tipificación LIPT-5D (45 Laboral / 18 Escolar K-12) + Triage Scoped:** Conductas observables diferenciadas para trabajo y escuela K-12 real, detector no destructivo de absolutos (`redFlagBox`) y **Triage de Emergencia Física filtrado por ámbito** (`emergencyTriageBox` con rutas separadas por trabajo vs infancia).
3. **4 Preguntas Popperianas + Toggle Nodo 4 + Linter Forense SSOT:** Sustitución global segura Unicode (`profiles/forensic_rules.json` en plano fáctico y multilingüe sin referencias apócrifas), control real del Puente de Oro (`Node4`) e indicador `#dagProgress` (`Paso X/5`).
4. **Puente de Oro, Tax Engine MX e Invariantes Universales (Nodos 3–5):** En `MX`, tarifa mensual oficial completa de **11 tramos (Anexo 8 RMF 2026)** con Art. 93-XIII estricto (`> 6` meses); en modo `Universal` y overlays `US`/`FR`/`IL`, acuerdo de preservación sin mezclar asesoría fiscal privada en la hoja impresa y con respeto a `#chkGardenLeave`. En Escuela, resguardo 24h y deber de cuidado sin controles laborales.
5. **Ergonomía, Guía de Abogado Especialista, Impresión 1:1 y Sellado `receipt.v2`:** Bloque interactivo en Paso 4 y drawer con perfil exacto de especialista a buscar y evitar, directorio oficial de verificación y rutas gratuitas estatales, `<dialog>` Top-Layer con guardia `Esc`, purga volátil en `pagehide` (`!e.persisted`), escala `9pt`/`8pt` estable con SHA-256 legible, recibo `beynora.receipt.v2`, 5 Prebunks, Minuta 15m y **Acta de Entrega IT**.

*(Política OPSEC Git en este repositorio: commits firmados localmente con identidad colectiva `Betsela Core <core@beynora.invalid>` en `UTC`, más compuerta automática pre-build/CI anti-fugas sobre archivos rastreados.)*

---

## 🏗️ 2. Arquitectura Modular del Repositorio (`beynora/`)

```text
beynora/
├── Cargo.toml                          # Workspace Rust 2024
├── package.json                        # Vite + Node test runner (isomorphic, features, E2E Edge)
├── vite.config.js                      # Build dual MX/INTL (__BEYNORA_MX_TAX__), assetsInlineLimit: 0
├── deploy_beynora.ps1                  # Pre-flight unificado, Cloudflare Pages + GitHub Pages
├── .github/workflows/deploy_pages.yml  # CI/CD Ubuntu: rebuild limpio -> Cloudflare/GH Pages
├── SPEC_S1.md & PROTOCOLO_PILOTO_5_USUARIOS.md & PILOTO_N5_BITACORA.md
├── crates/beynora-core/src/            # Oráculo Art. 96 (2026), Linter, DAG gregoriano, JCS/--verify-receipt y compiler/
├── profiles/                           # SSOT MX base + stubs Fase 2 congelados ($WIP=1)
├── languages/{es,en-us,fr-fr,he-il}/   # Paquetes LTR/RTL: lang.toml + strings.json + presets.json + LEGAL_REVIEW_CHECKLIST.md
├── web/                                # UI Apple HIG (events_binder.js modular, CSS tokens Letter/A4, BiDi .ltr-iso)
├── quarantine/s2_s3/                   # Módulos diferidos de Sistemas 2 y 3 (fuera del bundle S1)
├── tests/                              # Golden Suite Rust, paridad Rust<->JS, legibilidad ES/EN/FR/HE Abjad y E2E 4 Quines
└── dist/                               # Solo _headers rastreado en Git; HTMLs y manifiestos generados en CI/deploy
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
