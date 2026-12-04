# 🛡️ Beynora — El Escudo Soberano en Piso Cero (v0.8)
## Suite Local-First de Autodefensa Probatoria, Cédula de Preclusión y Puente de Oro ($WIP = 1$)

> **Estado del Proyecto:** ✅ **Sistema 1 (Núcleo Bipolar: Laboral con 3 Sub-compuertas + Escolar K-12) en Silicio**  
> **Portal Web Público (GitHub Pages):** [`https://beynora.github.io/`](https://beynora.github.io/)  
> **Repositorio Clonable:** `git clone https://github.com/beynora/beynora.github.io.git`  
> **Costo de Reposo y Monetización:** **Sin fines de lucro · \$0.00 USD/mes de por vida** (`dist/index.html` y `dist/beynora.html`)  
> **Invarianza de Red:** **$C = 0\text{ bits}$** (CSP `connect-src 'none'`, `0` `fetch()`, `0` `data:text/css`)  
> **Presupuesto de Silicio:** **$\le 80\text{ KB}$** (`< 21\text{ KB}$ gzip, $\le 350$ nodos DOM en `<body>`, compatible `file://` y móvil `<= 768px`)  
> **Salida Material:** **Exactamente 1 Hoja Carta física** (`215.9 × 279.4 mm`, QR texto plano verificable offline + recuadro de acuse `50 × 40 mm`)  

---

## 🏛️ 1. Propósito y Alcance Verificado (v0.8)

Beynora interrumpe la conversión de la hostilidad laboral o escolar en daño material irreparable generando en $< 3\text{ minutos}$ una **Cédula Formal de Preclusión Fiduciaria** en exactamente **1 hoja Carta física**:
1. **Personalidad Jurídica, Sub-compuertas México y Constatación (Nodo 0):** Promovente/Tutor (Art. 425 CCF), Entidad + domicilio opcional, destinatario formal (**Representante Legal con Poder General para Pleitos y Cobranzas** en laboral con selector `Corporativo SOX` / `PyME STPS` / `Gobierno OIC`), Fecha Cierta, Canal comprobable + hash SHA-256 local en RAM para archivos ($\le 25\text{ MB}$) y umbral narrativo Unicode (`chars().count() >= 15`).
2. **Tipificación LIPT-5D + `LIPT_OTHER` + Red-Flags:** Selección binaria de conductas observables + opción libre corta `LIPT_OTHER`, frecuencia/duración y detector no destructivo de absolutos, etiquetas clínicas y calificaciones penales.
3. **4 Preguntas Popperianas + Toggle Nodo 4 + Linter Forense SSOT:** Sustitución global segura Unicode (`profiles/forensic_rules.json`), control real del Puente de Oro (`Node4`) e indicador `#dagProgress` (`Paso X/5`).
4. **Puente de Oro y Tarifa Art. 96 LISR 2026 (Nodos 3–5):** Tarifa mensual oficial completa de **11 tramos (Anexo 8 RMF 2026)** en centavos enteros con Art. 93-XIII estricto (`< 6` meses = `0` años exentos, sobre indemnización por separación), Entrega contra Pago (DvP) ante CFCRL y *Eligible for Rehire* en Trabajo; o resguardo 24h bajo CCF Arts. 425/1924, LGDNNA y ley estatal en Escuela.
5. **Ergonomía, Integridad de Impresión y OPSEC HUM-011:** `<dialog>` Top-Layer con guardia `Esc`, `autocomplete="off"`, purga volátil en `pagehide` (preservando historial anónimo hasta `Shift+Esc`), penalización de `\n` + medición real `scrollHeight` + bloqueo ante overflow persistente, QR en texto plano con verificador offline `#verifySealDrawer`, 5 Prebunks, Minuta 15m y **Acta de Entrega IT**.

*(Política OPSEC Git en este repositorio: commits firmados localmente con identidad colectiva `Betsela Core <core@beynora.invalid>` y marcas horarias en `UTC`.)*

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
├── languages/<lang>/                   # lang.toml + strings.json completos en runtime (stubs en languages/stubs/)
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
