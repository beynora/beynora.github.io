# 🛡️ Beynora — Documentación Factual Soberana y Resguardo Probatorio (v3.1.0)
## Suite Local-First Universal + Country Overlays LTR/RTL (`es-MX`, `en-US`, `fr-FR`, `he-IL`) — `$0.00/mes`, `C = 0 bits`

> **Estado del Proyecto:** ✅ **Sistema 1 v3.1.0 (Compactación de Tuplas, Pliegue Móvil `<= 320px` + Fitts `>= 48px`, Lenguaje Llano sin Jerga Interna, Resumen WhatsApp para Abogado, Escalera de Fecha 3 Niveles, Polimorfismo K-12, 5 Satélites Estáticos + `SHA256SUMS.txt` y Distribución Soberana sin Dependencia de Terceros)**  
> **Especificación Operativa Vigente:** [`SPEC_S1.md`](SPEC_S1.md) (ver también [`PROTOCOLO_PILOTO_5_USUARIOS.md`](PROTOCOLO_PILOTO_5_USUARIOS.md) y compuerta post-release en [`PILOTO_N5_BITACORA.md`](PILOTO_N5_BITACORA.md))  
> **Hosting Soberano & Modo Portable:** GitHub Pages ([`https://beynora.github.io/`](https://beynora.github.io/), [`/es-mx/`](https://beynora.github.io/es-mx/), [`/en-us/`](https://beynora.github.io/en-us/), [`/fr-fr/`](https://beynora.github.io/fr-fr/), [`/he-il/`](https://beynora.github.io/he-il/)) + Satélites estáticos ([`/abogados/`](https://beynora.github.io/abogados/), [`/guia/`](https://beynora.github.io/guia/), [`/SHA256SUMS.txt`](https://beynora.github.io/SHA256SUMS.txt)) + Modo Portable Offline `file://` (`beynora.html`), con CSP `connect-src 'none'` embebida en `<head>` (y `dist/_headers` para autoalojamiento estático propio sin dependencia de Cloudflare Pages ni de terceros):
> · Manifiesto Estático Multi-Quine: [`/lang_manifest.json`](https://beynora.github.io/lang_manifest.json) | [`/build_manifest.json`](https://beynora.github.io/build_manifest.json)  
> **Repositorio Clonable:** `git clone https://github.com/beynora/beynora.github.io.git`  
> **Costo de Reposo y Monetización:** **Sin fines de lucro · \$0.00 USD/mes de por vida** (`dist/index.html` y `dist/beynora.html`)  
> **Invarianza de Red:** **$C = 0\text{ bits}$** (CSP `connect-src 'none'`, `0` `fetch()`, `0` `data:text/css`, anti-`iframe`)  
> **Presupuesto de Silicio:** **$\le 140\text{ KB}$ raw / $\le 40\text{ KB}$ gzip** (`zlib level 9`, $\le 350$ nodos DOM en `<body>`, compatible `file://` y móvil `<= 768px`, targets `>= 48px`)  
> **Salida Material:** **Exactamente 1 Hoja Carta física** (`215.9 × 279.4 mm`, QR texto plano verificable offline + recuadro de acuse `50 × 40 mm`)  

---

## 🏛️ 1. Propósito y Alcance Verificado (v3.1.0)

Beynora interrumpe la conversión de la hostilidad laboral o escolar en daño material irreparable guiando al usuario en **3 Modos (`Preparar`, `Ventanilla`, `Verificar`) y 4 Pasos (`Datos`, `Hechos`, `Acuerdo`, `Sellar`)** con inicio limpio (`BLANK`) para emitir en $< 3\text{ minutos}$ una **Cédula Formal de Preservación Probatoria** en exactamente **1 hoja física (`A4` o `Letter`, conmutador dinámico)**:
1. **Personalidad Jurídica, Drawer de Idioma/País (`#localeSettingsDrawer`) y Pliegue Móvil (`<= 320px`):** Controles compactados en un único `<details id="localeSettingsDrawer">` con chip vivo (`ES · MX` / `EN · Universal · A4`), botones `>= 48px` Fitts en `.apple-toolbar` de 1 sola fila móvil (`<= 56px`), etiqueta polimórfica `#lblRfc` para grado escolar K-12 y plazos procesales por sub-compuerta (`35d` US EEO, `45d` FR TA, `270d` IL denunciantes, `45d` MX Art. 518 LFT, `60d` Universal).
2. **Tipificación LIPT-5D (45 Laboral / 18 Escolar K-12) + Triage Scoped:** Conductas observables diferenciadas para trabajo y escuela K-12 real (`CONDUCTAS DOCUMENTADAS:` en hoja escolar), detector no destructivo de absolutos (`redFlagBox`) y **Triage de Emergencia Física filtrado por ámbito** (`emergencyTriageBox`).
3. **4 Preguntas Popperianas + Toggle Nodo 4 + Linter Forense en Tuplas:** Reglas `forensicRules`, `redFlagTerms`, `emergencyTriageTerms` y `lipt_questions` compactadas como tuplas deterministas en `projection.rs`, lenguaje llano sin jerga interna y cláusula Universal libre de duplicación.
4. **Handoff para Abogado, Escalera de Fecha 3 Niveles y Tax Engine MX:** Botón `#btnCopyLawyerSummary` (resumen plano 8–10 líneas listo para WhatsApp/correo) y nota explícita en Paso 4 de los 3 niveles de fecha cierta; tarifa mensual MX (Anexo 8 RMF 2026) con Art. 93-XIII estricto en `MX`, y resguardo escolar 24h sin controles laborales en K-12.
5. **Satélites Estáticos + `SHA256SUMS.txt` y Verificación 3 Pasos:** Emisión estática sin JS (`<= 12 KB`) en `abogados/index.html`, `en-us/lawyers.html`, `fr-fr/avocats.html`, `he-il/lawyers.html` (`rtl`) y `guia/index.html` + `SHA256SUMS.txt`, explicación llana `#verifyPlainGuide` en Modo 3, guía especialista unificada en Paso 4 (`#specialistGuideStep4`), recibo `beynora.receipt.v2`, 5 Prebunks, Minuta 15m y **Acta de Entrega IT**.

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
├── web/                                # UI Apple HIG >=48px, #localeSettingsDrawer, #btnCopyLawyerSummary, BiDi .ltr-iso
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
