# Inventario Exhaustivo del Proyecto: Beynora (v0.7 Sistema 1 Bipolar)

> **Propósito del Documento:** Inventario maestro SSOT actualizado tras la ejecución completa de la Ruta Crítica v0.6–v0.7 (`SLICE-01`..`SLICE-30`, Decisiones `D-01`..`D-26`). Registra la arquitectura activa de **Sistema 1 Puro** (`corporate_labor` y `k12_school_bullying`), sus motores isomórficos Rust/JS, compilador Quine modular (`<= 65,000 B`, `<= 350` DOM), pruebas y artefactos desplegables. STT/audio, OCR pesado y cloud están podados permanentemente ($C=0$ bits).

---

## 1. Núcleo Rust y Compilador Quine (`crates/beynora-core/`)

* **`crates/beynora-core/Cargo.toml` & `Cargo.toml`**: Workspace Rust `beynora-core` (`sha2`, `hex`, `serde`, `serde_json`, `chrono`).
* **`crates/beynora-core/src/lib.rs`**: Re-exportación pública del núcleo soberano (`profile`, `tax`, `crypto`, `linter`, `dag`, `compiler`).
* **`crates/beynora-core/src/main.rs`**: CLI soberano (`--build-quine`, `--audit-budget`, `--lang <slug>`) con validación honesta contra `languages/<lang>/strings.json` y autodetección de rutas.
* **`crates/beynora-core/src/compiler/{mod.rs,minify.rs,audit.rs}`**: Pipeline único modular Vite (`dist_webapp`) -> Quine HTML (`dist/beynora.html`, copia idéntica `dist/index.html`, `dist/.nojekyll` y `dist/build_manifest.json`). Implementa minificación HTML/CSS segura, alias CSS (`--a`..), proyección estricta de `window.__BEYNORA_DATA__` (`lang.toml`, `strings.json`, 2 perfiles S1, `forensicRules` y `redFlagTerms`), contador real DOM en `<body>` y compuerta Cero-Red/CSP.
* **`crates/beynora-core/src/tax.rs`**: Motor fiscal fiduciario en centavos enteros `u64`/`u128` con tarifa mensual oficial Art. 96 LISR Anexo 8 RMF 2026 (11 tramos), Art. 93-XIII (90 UMAs/año, UMA 2026 `11,731` centavos) y Art. 95 LISR.
* **`crates/beynora-core/src/dag.rs`**: Máquina DAG Fail-Fast con umbral UTF-8 por caracteres (`chars().count() >= 15`), personalidad jurídica, fecha cierta, LIPT, criba Popperiana, puerta fiduciaria, puerta explícita `Node4GoldenBridge` y cotas Leymann.
* **`crates/beynora-core/src/linter.rs`**: Linter forense Anti-DARVO (`sanitize_facts`) + detector no destructivo `detect_red_flags` desde `profiles/forensic_rules.json` (`rules` + `red_flag_terms`).
* **`crates/beynora-core/src/crypto.rs`**: Serialización canónica JCS (RFC 8785 §3.2.3 con ordenamiento estricto por code units UTF-16) y digest SHA-256 determinista.
* **`crates/beynora-core/src/profile.rs`**: Contrato declarativo de perfiles (`DomainProfile`, `LiptQuestion`, `FiduciaryGate`, `GoldenBridgeConfig`, `KitVentanilla`, `LegalDrawer`).

---

## 2. Configuraciones SSOT e Internacionalización (`profiles/`, `languages/`)

* **`profiles/forensic_rules.json`**: Fuente Única de Verdad (SSOT) de las `6` reglas del Linter Forense Anti-DARVO (compartida por Rust `include_str!` y JS `__BEYNORA_DATA__.forensicRules`).
* **`profiles/corporate_labor.json`**: Perfil `corporate_labor` (`MX_LISR_93`, UMA 2026 `11731` centavos, `Eligible for Rehire`, 4 preguntas LIPT-5D, 3 filtros popperianos, `kit_ventanilla` completo y `legal_drawer`).
* **`profiles/k12_school_bullying.json`**: Perfil `k12_school_bullying` (`tax_regime: NONE`, Art. 425 y 1924 CCF *in vigilando*, 4 preguntas LIPT escolares, 3 filtros popperianos, `kit_ventanilla` y `legal_drawer`).
* **`profiles/stubs/`**: Perfiles diferidos (`border_consular.json`, `commercial_gpa.json`, `hospital_residency.json`) excluidos de la compilación Quine S1.
* **`languages/es/strings.json` & `languages/{es,en,fr,he}/lang.toml`**: Build single-language honesta compilada desde SSOT.
* **`web/js/print_guard.js` & `web/js/app.js`**: Orquestación + detección `isInAppBrowser()`, medidor `#sheetCapacityBar` con `.sheet-compact`, `<dialog>` Top-Layer + guardia `Esc`, Minuta 15 min copiable y purga `pagehide`.
* **`web/js/presets.js` & `web/js/i18n.js`**: Catálogo esbelto de 3 presets (`G-01`, `G-11`, `BLANK`) con 4 checks Popperianos, y adaptador single-lang SSOT.

---

## 3. WebApp Modular Apple HIG y Motores Isomórficos (`web/`)

* **`vite.config.js` & `package.json`**: Configuración Vite `root: 'web'`, `outDir: '../dist_webapp'`, `emptyOutDir: true`, `modulePreload: false`, `assetsInlineLimit: 0` y `define: { __BEYNORA_QUINE_BUILD__: 'true' }` (tree-shaking de tablas de respaldo solo para `node --test`).
* **`web/index.html`**: Interfaz modular Apple HIG S1 puro (sin `<select>`, sin `#workspaceS2`/`#workspaceS3`), barra móvil (`Editar Caso` / `Ver Cédula Carta`), inspector de 4 tarjetas socráticas, `<details class="legal-drawer">`, `<details class="kit-ventanilla">`, overlay de sigilo `#stealthTerminalOverlay` y modal de telemetría anónima `#feedbackModal`.
* **`web/css/tokens.css`, `layout.css`, `sheet.css`, `print.css`**: Sistema CSS modular con breakpoint móvil `<= 768px` (cero overflow a `375px`), targets táctiles `>= 44px`/`48px`, hoja notarial Carta (`215.9mm x 279.4mm`) y confinamiento estricto `@media print` a 1 página con caja física `50mm x 40mm`.
* **`web/js/app.js`**: Orquestador delgado UI -> `tax_calculator`, `linter_forense`, `dag_engine`, `crypto_ots`, `sheet_renderer`, `stealth_overlay`, `presets`, `i18n` y `telemetry`.
* **`web/js/tax_calculator.js`**: Espejo isomórfico LISR Art. 93/95 con firma obligatoria por objeto nombrado (`{ settlementCents, monthlySalaryCents, tenureYears, umaDailyCents }`, ARB-BEYNORA-24).
* **`web/js/dag_engine.js`**: Espejo isomórfico de `dag.rs` (`evaluateDag`, cotas Leymann y Fail-Fast).
* **`web/js/linter_forense.js`**: Espejo isomórfico de `linter.rs` leyendo `__BEYNORA_DATA__.forensicRules`.
* **`web/js/crypto_ots.js`**: JCS UTF-16 RFC 8785 + fallback FIPS 180-4 puro JS (`sha256Pure`) cuando `window.crypto.subtle` no está disponible (`file://`).
* **`web/js/qr_svg.js`**: Codificador QR vectorial ISO/IEC 18004 autónomo ($GF(256)$ `0x11D`, versiones 4-L `33x33` y 5-L `37x37`).
* **`web/js/sheet_renderer.js`**: Renderizador de Hoja Carta (`Eligible for Rehire` / `Garden Leave` en laboral; Patria Potestad Art. 425 / Art. 1924 CCF en escolar sin LISR), QR y sello SHA-256.
* **`web/js/stealth_overlay.js`**: Camuflaje HUM-011 (`Esc` no destructivo en 0 ms vs `Shift+Esc` / botón purga RAM).
* **`web/js/presets.js`**: Casos modelo (`G-01`, `G-02`, `G-11`, `G-12`, `BLANK`) con campos DAG y Leymann completos.
* **`web/js/i18n.js`**: Adaptador i18n (`ES`/`EN`/`FR`/`HE`, RTL para `he`).
* **`web/js/telemetry.js`**: Almacenamiento anónimo local-only sin borradores sensibles en `localStorage` (`saveLocalCase` eliminado) y exportación manual `downloadAnonymousTelemetryJson()`.

---

## 4. Pruebas Vigentes, Despliegue y Cuarentena (`tests/`, `dist/`, `quarantine/`)

* **`tests/calibration_golden_cases.json` & `tests/golden_tests.rs`**: Suite dorada Rust de `20` casos (`16` positivos + `4` controles negativos `G-09`, `G-10`, `G-19`, `G-20`) y validación de perfiles.
* **`tests/isomorphic_parity.js` & `tests/webapp_features.test.js`**: Paridad matemática/criptográfica/DAG/Linter entre Rust y JS (`node --test`).
* **`tests/e2e_quine.test.js`**: Compuerta E2E Headless nativa sobre `Microsoft Edge` vía CDP (`DevToolsActivePort` + WebSocket + `Page.printToPDF`): valida presupuesto `<65 KB`, CSP real de `dist/_headers`, montos G-01 en DOM, Escolar sin LISR, Fail-Fast, `Esc` vs `Shift+Esc`, móvil `375px` sin overflow, modo `file://` con `sha256Pure` y PDF exacto de 1 hoja Carta.
* **`deploy_beynora.ps1`, `.github/workflows/deploy_pages.yml`, `wrangler.toml`, `dist/.nojekyll` & `dist/_headers`**: Pipeline único de build, auditoría, pruebas, despliegue automático en **GitHub Pages** (con `<meta http-equiv="Content-Security-Policy">` `connect-src 'none'` en `web/index.html`) y soporte opcional de auto-hospedaje en Cloudflare Pages (`dist/_headers`).
* **`dist/index.html`, `dist/beynora.html` & `dist/build_manifest.json`**: Artefactos finales compilados del Quine S1 v0.7 (`64,908 B`, `213` nodos DOM, `zero_network_verified: true`).
* **`quarantine/s2_s3/sistemas_expansion.js`**: Código diferido de Sistemas 2 y 3 retirado de `web/js/` (WIP = 1).

---

## 5. Documentación y Motores Estratégicos

* **`README.md`**, **`DEPLOYMENT_GUIDE.md`**, **`prd_mvp_beynora_sistema_1.md`**, **`prd_beynora_sistemas_2_3_pendientes.md`**, **`sistemas_guia.md`**, **`start_beynora.bat`**.
* **`ciencia/`**: Kernel epistémico completo (`00_INDICE_Y_MATRIZ_EPISTEMICA.md` .. `07_TRANSICION_DISCURSO_A_CONDUCTA_Y_MARCO_RIESGO.md`, incluyendo `04_ARBITRAJE_EPISTEMICO.md` con 24 arbitrajes).
* **`moat/` & `pragma/`**: Estrategia asimétrica, análisis de incentivos y economía física de cero costo de servidor.
