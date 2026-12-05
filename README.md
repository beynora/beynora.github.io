# 🛡️ Beynora — El Escudo Soberano en Piso Cero (v1.0.0)
## Suite Local-First Multi-Quine LTR/RTL (`es-MX`, `en-US`, `fr-FR`, `he-IL`) — `$0.00/mes`, `C = 0 bits`

> **Estado del Proyecto:** ✅ **Sistema 1 v1.0.0 (Multi-Quine Bipolar LTR/RTL Verificado End-to-End en Silicio)**  
> **Especificación Operativa Vigente:** [`SPEC_S1.md`](SPEC_S1.md) (ver también [`PROTOCOLO_PILOTO_5_USUARIOS.md`](PROTOCOLO_PILOTO_5_USUARIOS.md) y [`PILOTO_N5_BITACORA.md`](PILOTO_N5_BITACORA.md))  
> **Ediciones Públicas en Vivo (GitHub Pages):**  
> · Español México (`Letter`, LTR): [`https://beynora.github.io/`](https://beynora.github.io/) / [`/es-mx/`](https://beynora.github.io/es-mx/)  
> · English US (`Letter`, LTR, *draft legal review*): [`/en-us/`](https://beynora.github.io/en-us/)  
> · Français FR (`A4`, LTR, *draft legal review*): [`/fr-fr/`](https://beynora.github.io/fr-fr/)  
> · עברית IL (`A4`, RTL Nativo, *draft legal review*): [`/he-il/`](https://beynora.github.io/he-il/)  
> · Manifiesto Estático Multi-Quine: [`/lang_manifest.json`](https://beynora.github.io/lang_manifest.json) | [`/build_manifest.json`](https://beynora.github.io/build_manifest.json)  
> **Repositorio Clonable:** `git clone https://github.com/beynora/beynora.github.io.git`  
> **Costo de Reposo y Monetización:** **Sin fines de lucro · \$0.00 USD/mes de por vida** (`dist/index.html` y `dist/beynora.html`)  
> **Invarianza de Red:** **$C = 0\text{ bits}$** (CSP `connect-src 'none'`, `0` `fetch()`, `0` `data:text/css`, anti-`iframe`)  
> **Presupuesto de Silicio:** **$\le 80\text{ KB}$ raw / $\le 27\text{ KB}$ gzip** (`zlib level 9`, $\le 350$ nodos DOM en `<body>`, compatible `file://` y móvil `<= 768px`)  
> **Salida Material:** **Exactamente 1 Hoja Carta física** (`215.9 × 279.4 mm`, QR texto plano verificable offline + recuadro de acuse `50 × 40 mm`)  

---

## 🏛️ 1. Propósito y Alcance Verificado (v0.9.1)

Beynora interrumpe la conversión de la hostilidad laboral o escolar en daño material irreparable generando en $< 3\text{ minutos}$ una **Cédula Formal de Preclusión Fiduciaria** en exactamente **1 hoja Carta física**:
1. **Personalidad Jurídica, Sub-compuertas México y Evidencia Local (Nodo 0):** Promovente/Tutor (Art. 425 CCF), Entidad + domicilio opcional, destinatario formal (**Representante Legal con Poder General para Pleitos y Cobranzas** en laboral con selector `Corporativo SOX` / `PyME STPS` / `Gobierno OIC` y citas legales aisladas por sub-compuerta sin fuga SOX/D&O), Fecha Cierta con alerta Art. 518 LFT (`>= 45` días) y fechas futuras, Canal comprobable + hash SHA-256 local en RAM para archivos ($\le 25\text{ MB}$) y umbral narrativo Unicode (`chars().count() >= 15`).
2. **Tipificación LIPT-5D + `LIPT_OTHER` + Triage Clínico:** Selección binaria de conductas observables + opción libre corta `LIPT_OTHER` (limpiada al cambiar ámbito), frecuencia/duración, detector no destructivo de absolutos (`redFlagBox`) y **Triage de Emergencia Física** (`emergencyTriageBox` con `911`/autoridad).
3. **4 Preguntas Popperianas + Toggle Nodo 4 + Linter Forense SSOT:** Sustitución global segura Unicode (`profiles/forensic_rules.json`), control real del Puente de Oro (`Node4`) e indicador `#dagProgress` (`Paso X/5`).
4. **Puente de Oro y Tarifa Art. 96 LISR 2026 (Nodos 3–5):** Tarifa mensual oficial completa de **11 tramos (Anexo 8 RMF 2026)** en centavos enteros con Art. 93-XIII estricto (**fracción `> 6` meses** = `1` año exento; `<= 6` meses = `0`, sobre indemnización por separación) e ISR estimado visible en panel, Entrega contra Pago (DvP) ante CFCRL y *Eligible for Rehire* en Trabajo; o resguardo 24h bajo CCF Arts. 425/1924, LGDNNA y ley estatal en Escuela (sin controles laborales).
5. **Ergonomía, Impresión 1:1 Móvil/Desktop y Sellado `receipt.v2`:** `<dialog>` Top-Layer con guardia `Esc`, `autocomplete="off"`, purga volátil RAM + DOM en `pagehide` (`!e.persisted`, preservando historial anónimo hasta `Shift+Esc`), token anti-race `renderSeq`, escala `9pt`/`8pt` unificada pantalla/clon/impresión con caja `50 × 40 mm` íntegra y medición offscreen `.sheet-measure-host` tras sellado QR, recibo `beynora.receipt.v2` (paridad Rust↔JS vía `tenure_tenths`, descarga JSON offline), 5 Prebunks, Minuta 15m y **Acta de Entrega IT**.

*(Política OPSEC Git en este repositorio: commits firmados localmente con identidad colectiva `Betsela Core <core@beynora.invalid>` en `UTC`, más compuerta automática pre-build/CI anti-fugas sobre archivos rastreados.)*

---

## 🏗️ 2. Arquitectura Modular del Repositorio (`beynora/`)

```text
beynora/
├── Cargo.toml                          # Workspace Rust 2024
├── package.json                        # Vite + Node test runner (isomorphic, features, E2E Edge)
├── vite.config.js                      # modulePreload: false, assetsInlineLimit: 0
├── deploy_beynora.ps1                  # Pre-flight unificado y push a GitHub Pages
├── .github/workflows/deploy_pages.yml  # CI/CD Ubuntu -> GitHub Pages (.nojekyll + CSP <meta> + gzip <= 27KB)
├── SPEC_S1.md & PROTOCOLO_PILOTO_5_USUARIOS.md
├── crates/beynora-core/src/            # Oráculo Art. 96 (2026), Linter, DAG, JCS y compiler/{mod,i18n_pack,minify,audit}.rs
├── profiles/                           # SSOT MX base: corporate_labor.json, k12_school_bullying.json, forensic_rules.json
├── languages/{es,en-us,fr-fr,he-il}/   # Paquetes completos LTR/RTL: lang.toml + strings.json + presets.json + profiles/
├── web/                                # UI Apple HIG con CSS lógico RTL y BiDi isolation (.ltr-iso)
├── quarantine/s2_s3/                   # Módulos diferidos de Sistemas 2 y 3 (fuera del bundle S1)
├── tests/                              # Golden Suite Rust, paridad Rust<->JS, legibilidad ES/EN/FR y E2E Multi-Quine Edge Headless
└── dist/                               # index.html, beynora.html, {es-mx,en-us,fr-fr,he-il}/index.html, lang_manifest.json, .nojekyll, _headers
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
