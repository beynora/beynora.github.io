# 🛡️ Beynora — El Escudo Soberano en Piso Cero (v0.6)
## Suite Local-First de Autodefensa Probatoria, Cédula de Preclusión y Puente de Oro ($WIP = 1$)

> **Estado del Proyecto:** ✅ **Sistema 1 (Núcleo Bipolar: Laboral LFT/SOX + Escolar K-12) en Silicio**  
> **Portal Web Público (GitHub Pages):** [`https://memoestefani.github.io/beynora/`](https://memoestefani.github.io/beynora/)  
> **Repositorio Clonable:** `git clone https://github.com/memoestefani/beynora.git`  
> **Costo de Reposo y Monetización:** **Sin fines de lucro · \$0.00 USD/mes de por vida** (`dist/index.html` y `dist/beynora.html`)  
> **Invarianza de Red:** **$C = 0\text{ bits}$** (CSP `connect-src 'none'`, `0` `fetch()`, `0` `data:text/css`)  
> **Presupuesto de Silicio:** **$< 65\text{ KB}$** ($\le 350$ nodos DOM en `<body>`, compatible `file://` y móvil `<= 768px`)  
> **Salida Material:** **Exactamente 1 Hoja Carta física** (`215.9 × 279.4 mm`, QR SVG offline + recuadro de acuse `50 × 40 mm`)  

---

## 🏛️ 1. Propósito y Alcance Verificado (v0.6)

Beynora interrumpe la conversión de la hostilidad laboral o escolar en daño material irreparable generando en $< 3\text{ minutos}$ una **Cédula Formal de Preclusión Fiduciaria** en exactamente **1 hoja Carta física**:
1. **Personalidad Jurídica y Constatación (Nodo 0):** Promovente/Tutor en Patria Potestad (Art. 425 CCF), Razón Social o Plantel, Fecha Cierta y Canal comprobable.
2. **Tipificación LIPT-5D + Cotas Leymann (Nodo 1):** Selección binaria de conductas observables más frecuencia semanal y duración $\ge 6$ meses para distinguir *Apercibimiento Preventivo* de *Hostigamiento Sistemático LIPT-5D Acreditado*.
3. **Criba Popperiana (Nodo 2) y Linter Forense SSOT:** Sustitución global segura Unicode de insultos, amenazas y narrativas de culpa colectiva (`profiles/forensic_rules.json`) sin adjetivación difamatoria.
4. **Puente de Oro y Optimización Fiscal (Nodos 3–5):** Convenio bilateral Art. 53-I LFT con exención Art. 93 Fracc. XIII LISR (90 UMAs/año, UMA configurable), *Garden Leave* y cláusula expresa *Eligible for Rehire* en ámbito Laboral; o medidas cautelares 24h bajo Art. 1924 CCF (*in vigilando*) en ámbito Escolar.
5. **Seguridad Operacional HUM-011:** Tecla `Esc` (o doble toque superior derecho) despliega overlay de consola técnica en `0 ms` sin borrar RAM; `Shift+Esc` / `Purgar RAM` ejecuta el borrado destructivo.

*(Los Sistemas 2 y 3, OpenTimestamps en red y los 3 perfiles stub de Fase 2 permanecen en Estacionamiento $WIP = 1$ hasta validar los primeros 10 casos reales.)*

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
├── crates/beynora-core/src/            # Oráculo fiscal, Linter SSOT, DAG, RFC 8785 UTF-16 y Compilador Quine
├── profiles/                           # SSOT: corporate_labor.json, k12_school_bullying.json, forensic_rules.json
├── languages/{es,en,fr,he}/lang.toml   # Metadatos por idioma/jurisdicción compilados en __BEYNORA_DATA__
├── web/                                # UI Apple HIG modular (CSS tokens/layout/sheet/print + JS ESNext)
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
