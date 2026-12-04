# 🛡️ Beynora — El Escudo Soberano en Piso Cero (v0.7)
## Suite Local-First de Autodefensa Probatoria, Cédula de Preclusión y Puente de Oro ($WIP = 1$)

> **Estado del Proyecto:** ✅ **Sistema 1 (Núcleo Bipolar: Laboral LFT/SOX + Escolar K-12) en Silicio**  
> **Portal Web Público (GitHub Pages):** [`https://beynora.github.io/`](https://beynora.github.io/)  
> **Repositorio Clonable:** `git clone https://github.com/beynora/beynora.github.io.git`  
> **Costo de Reposo y Monetización:** **Sin fines de lucro · \$0.00 USD/mes de por vida** (`dist/index.html` y `dist/beynora.html`)  
> **Invarianza de Red:** **$C = 0\text{ bits}$** (CSP `connect-src 'none'`, `0` `fetch()`, `0` `data:text/css`)  
> **Presupuesto de Silicio:** **$< 65\text{ KB}$** ($\le 350$ nodos DOM en `<body>`, compatible `file://` y móvil `<= 768px`)  
> **Salida Material:** **Exactamente 1 Hoja Carta física** (`215.9 × 279.4 mm`, QR SVG offline + recuadro de acuse `50 × 40 mm`)  

---

## 🏛️ 1. Propósito y Alcance Verificado (v0.7)

Beynora interrumpe la conversión de la hostilidad laboral o escolar en daño material irreparable generando en $< 3\text{ minutos}$ una **Cédula Formal de Preclusión Fiduciaria** en exactamente **1 hoja Carta física**:
1. **Personalidad Jurídica y Constatación (Nodo 0):** Promovente/Tutor (Art. 425 CCF), Entidad, Fecha Cierta, Canal comprobable y umbral narrativo Unicode (`chars().count() >= 15`).
2. **Tipificación LIPT-5D + Cotas Leymann (Nodo 1) + Red-Flags:** Selección binaria de conductas observables, frecuencia/duración y detector no destructivo de absolutos, etiquetas clínicas y calificaciones penales.
3. **4 Preguntas Popperianas (Nodo 2) y Linter Forense SSOT:** Sustitución global segura Unicode (`profiles/forensic_rules.json`) + `red_flag_terms`.
4. **Puente de Oro y Tarifa Art. 96 LISR 2026 (Nodos 3–5):** Tarifa mensual oficial completa de **11 tramos (Anexo 8 RMF 2026)** en centavos enteros con exención Art. 93-XIII (90 UMAs/año), Entrega contra Pago (DvP) ante CFCRL y *Eligible for Rehire* en Trabajo; o resguardo 24h bajo CCF Arts. 425/1924, LGDNNA y ley estatal en Escuela.
5. **Ergonomía, WebView y Seguridad Operacional HUM-011:** `<dialog>` Top-Layer con guardia `Esc`, `autocomplete="off"`, purga volátil en `pagehide`, medidor de capacidad y auto-compactación `.sheet-compact` (`8pt`) a 1 hoja, alerta `isInAppBrowser()` (WhatsApp/FB/IG), 5 Prebunks, checklist IT y botón rápido para **Minuta de 15 min**.

*(Los Sistemas 2 y 3, STT/audio, OCR pesado y cuentas en nube permanecen podados/fuera de alcance bajo $C = 0$ bits.)*

---

## 🏗️ 2. Arquitectura Modular del Repositorio (`beynora/`)

```text
beynora/
├── Cargo.toml                          # Workspace Rust 2024
├── package.json                        # Vite + Node test runner (isomorphic, features, E2E Edge)
├── vite.config.js                      # modulePreload: false, assetsInlineLimit: 0
├── deploy_beynora.ps1                  # Pre-flight unificado y push a GitHub Pages
├── .github/workflows/deploy_pages.yml  # CI/CD Ubuntu -> GitHub Pages (.nojekyll + CSP <meta>)
├── wrangler.toml                       # Alternativa opcional Cloudflare Pages (dist/_headers)
├── crates/beynora-core/src/            # Oráculo fiscal Art. 96 (2026), Linter SSOT, DAG, JCS y compiler/{mod,minify,audit}.rs
├── profiles/                           # SSOT: corporate_labor.json, k12_school_bullying.json, forensic_rules.json
├── languages/<lang>/                   # lang.toml + strings.json compilados en __BEYNORA_DATA__ (single-lang)
├── web/                                # UI Apple HIG modular (CSS tokens/layout/sheet/print + JS incl. print_guard.js)
├── quarantine/s2_s3/                   # Módulos diferidos de Sistemas 2 y 3 (fuera del bundle S1)
├── tests/                              # Golden Suite N=20 (con 4 negativos), paridad JS y E2E Edge Headless
└── dist/                               # index.html, beynora.html, .nojekyll, _headers y build_manifest.json
```

---

## ⚡ 3. Comandos de Verificación y Compilación

```powershell
# 1. Compilar frontend modular + Quine HTML + auditar presupuesto/DOM/CSP + tests Rust + JS + E2E Edge
powershell -ExecutionPolicy Bypass -File .\deploy_beynora.ps1 -DryRun

# 2. Pruebas Rust (en serie para host 8 GB RAM)
cargo test --package beynora-core -j 1 -- --test-threads=1

# 3. Pruebas JS + Compuerta E2E Edge Headless sobre dist/index.html
npm test
```
