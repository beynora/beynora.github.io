# Inventario Exhaustivo del Proyecto: Beynora (v0.9.1 Sistema 1 Bipolar)

> **Propósito del Documento:** Inventario maestro SSOT actualizado tras la ejecución completa de la Ruta Crítica v0.6–v0.9.1 (`SLICE-01`..`SLICE-61`, Decisiones `D-01`..`D-59`). Registra la arquitectura activa de **Sistema 1 Puro** (`corporate_labor` con 3 sub-compuertas aisladas + `k12_school_bullying`), sus motores isomórficos Rust/JS, compilador Quine modular (`<= 80,000 B` raw, `<= 27,000 B` gzip, `<= 350` DOM), pruebas E2E v0.9.1 y especificación operativa vigente en [`SPEC_S1.md`](../SPEC_S1.md). STT/audio, OCR pesado y cloud están podados permanentemente ($C=0$ bits).

---

## 1. Núcleo Rust y Compilador Quine (`crates/beynora-core/`)

* **`crates/beynora-core/Cargo.toml` & `Cargo.toml`**: Workspace Rust `beynora-core` `v0.9.1` (`sha2`, `hex`, `serde`, `serde_json`).
* **`crates/beynora-core/src/lib.rs`**: Re-exportación pública del núcleo soberano (`profile`, `tax`, `crypto`, `linter`, `dag`, `compiler`).
* **`crates/beynora-core/src/main.rs`**: CLI soberano (`--build-quine`, `--audit-budget`, `--lang <slug>`) con validación honesta contra `languages/<lang>/strings.json` y autodetección de rutas.
* **`crates/beynora-core/src/compiler/{mod.rs,minify.rs,audit.rs}`**: Pipeline único modular Vite (`dist_webapp`) -> Quine HTML (`dist/beynora.html`, copia idéntica `dist/index.html`, `dist/.nojekyll` y `dist/build_manifest.json`) procesando `print.css` sin duplicación. Implementa minificación HTML/CSS segura, alias CSS (`--a`..), proyección estricta de `window.__BEYNORA_DATA__` (`lang.toml`, `strings.json`, 2 perfiles S1, `forensicRules`, `redFlagTerms` y `emergencyTriageTerms`), contador real DOM en `<body>` y compuerta Cero-Red/CSP.
* **`crates/beynora-core/src/tax.rs`**: Motor fiscal fiduciario en centavos enteros `u64`/`u128` con tarifa mensual oficial Art. 96 LISR Anexo 8 RMF 2026 (11 tramos), Art. 93-XIII estricto (fracción `> 6` meses = `1` año exento, `<= 6` meses = `0`, 90 UMAs/año, UMA 2026 `11,731` centavos), `missing_salary_basis` y Art. 95 LISR.
* **`crates/beynora-core/src/dag.rs`**: Máquina DAG Fail-Fast con umbral UTF-8 por caracteres (`chars().count() >= 15`), personalidad jurídica, fecha cierta, LIPT, criba Popperiana, puerta fiduciaria, puerta explícita `Node4GoldenBridge` y cotas Leymann.
* **`crates/beynora-core/src/linter.rs`**: Linter forense Anti-DARVO (`sanitize_facts`), detector no destructivo `detect_red_flags` y detector clínico de seguridad física `detect_emergency_triage` desde `profiles/forensic_rules.json` (`rules`, `red_flag_terms`, `emergency_triage_terms`).
* **`crates/beynora-core/src/crypto.rs`**: Canonicalización JCS (RFC 8785 §3.2.3 con ordenamiento UTF-16), `ReceiptPayloadV2` (`tenure_tenths: u64` entero sin flotantes) y digest SHA-256 determinista (`canonical_receipt_v2_sha256`).
* **`crates/beynora-core/src/profile.rs`**: Contrato declarativo de perfiles (`Profile`, `SubGateConfig`, `LiptQuestion`, `FiduciaryGateConfig`, `GoldenBridgeConfig`, `KitVentanilla` con `acta_it_plantilla`, `LegalDrawerContent`).

---

## 2. Configuraciones SSOT e Internacionalización (`profiles/`, `languages/`)

* **`profiles/forensic_rules.json`**: Fuente Única de Verdad (SSOT) de las `6` reglas del Linter Forense Anti-DARVO (compartida por Rust `include_str!` y JS `__BEYNORA_DATA__.forensicRules`).
* **`profiles/corporate_labor.json`**: Perfil `corporate_labor` (`MX_LISR_93`, UMA 2026 `11731` centavos, `Eligible for Rehire`, 4 preguntas LIPT-5D, 3 filtros popperianos, `kit_ventanilla` completo y `legal_drawer`).
* **`profiles/k12_school_bullying.json`**: Perfil `k12_school_bullying` (`tax_regime: NONE`, Art. 425 y 1924 CCF *in vigilando*, 4 preguntas LIPT escolares, 3 filtros popperianos, `kit_ventanilla` y `legal_drawer`).
* **`profiles/stubs/`**: Perfiles diferidos (`border_consular.json`, `commercial_gpa.json`, `hospital_residency.json`) excluidos de la compilación Quine S1.
* **`languages/es/strings.json` & `languages/stubs/{en,fr,he}/lang.toml`**: Build single-language honesta compilada desde SSOT (stubs incompletos aislados fuera de `languages/`).
* **`web/js/print_guard.js` & `web/js/app.js`**: Orquestación con token `renderSeq` (`D-30`), `pagehide` solo en RAM (`D-28`), `isInAppBrowser()`, penalización `\n` + `measureSheetOverflow()` con bloqueo de impresión si rebasa 1 hoja, Minuta 15 min y Acta IT (`buildActaIt`).
* **`web/js/presets.js` & `web/js/i18n.js`**: Catálogo esbelto de 3 presets (`G-01`, `G-11`, `BLANK`) con 4 checks Popperianos, y adaptador single-lang SSOT.

---

## 3. WebApp Modular Apple HIG y Motores Isomórficos (`web/`)

* **`vite.config.js` & `package.json`**: Configuración Vite `root: 'web'`, `outDir: '../dist_webapp'`, `emptyOutDir: true`, `modulePreload: false`, `assetsInlineLimit: 0` y `define: { __BEYNORA_QUINE_BUILD__: 'true' }` (tree-shaking de tablas de respaldo solo para `node --test`).
* **`web/index.html`**: Interfaz modular Apple HIG S1 puro (sin `<select>`, sin `#workspaceS2`/`#workspaceS3`), barra móvil (`Editar Caso` / `Ver Cédula Carta`), inspector de 4 tarjetas socráticas, `<details class="legal-drawer">`, `<details class="kit-ventanilla">`, overlay de sigilo `#stealthTerminalOverlay` y modal de telemetría anónima `#feedbackModal`.
* **`web/css/tokens.css`, `layout.css`, `sheet.css`, `print.css`**: Sistema CSS modular con escala unificada `9pt`/`8pt` entre pantalla, clon `.sheet-measure-host` y `@media print`, caja física preservada a `50mm x 40mm` en compacto, breakpoint móvil `<= 768px` (cero overflow a `375px`, `safe-area-inset-bottom`) y targets táctiles `>= 44px`/`48px`.
* **`web/js/app.js` & `web/js/inspector_ui.js`**: Orquestador delgado UI con anti-`iframe`, aislamiento escolar (`#btnCopyActaIt` y `#fbExencionWrap` ocultos), limpieza de `LIPT_OTHER`, `renderSeq` monotónico, medición de overflow tras `renderSheetSeal()` y `pagehide` (`!e.persisted`) limpiando RAM + DOM de Hoja Carta y diálogos.
* **`web/js/tax_calculator.js`**: Espejo isomórfico LISR Art. 93-XIII (`> 6` meses estricto) / 95 / 96 con firma por objeto nombrado (`{ settlementCents, monthlySalaryCents, tenureYears, umaDailyCents }`, `missingSalaryBasis` y `0` export test-only).
* **`web/js/dag_engine.js`**: Espejo isomórfico de `dag.rs` (`evaluateDag`, cotas Leymann y Fail-Fast).
* **`web/js/linter_forense.js`**: Espejo isomórfico de `linter.rs` (`sanitizeForensicText`, `detectRedFlags`, `detectEmergencyTriage`, `evaluatePrescriptionAlert` Art. 518 LFT) leyendo `__BEYNORA_DATA__`.
* **`web/js/crypto_ots.js`**: JCS UTF-16 RFC 8785 (`beynora.receipt.v2` con `tenure_tenths`), fallback `sha256Pure`, sellado SHA-256 local para archivos $\le 25\text{ MB}$ (`computeFileSha256`), descarga JSON offline (`downloadCanonicalReceiptJson`) y verificador offline (`verifySealHash`, v1/v2).
* **`web/js/qr_svg.js`**: Codificador QR vectorial ISO/IEC 18004 autónomo ($GF(256)$ `0x11D`) con payload texto plano auto-legible (`BEYNORA v2 | <fecha> | <ambito> | SHA256:<32hex>`).
* **`web/js/sheet_renderer.js`**: Renderizador de Hoja Carta con `sub_gates` México, domicilio opcional, destinatario formal *Representante Legal con Poder General para Pleitos y Cobranzas*, `LIPT_OTHER`, QR v2 y sello SHA-256.
* **`web/js/stealth_overlay.js`**: Camuflaje HUM-011 (`Esc` no destructivo, doble toque en `.suite-brand`, `Shift+Esc` / botón purga RAM).
* **`web/js/presets.js`**: Casos modelo (`G-01`, `G-11` limpio sin `subGate`/`antiguedad`, `BLANK`) con fechas dinámicas recientes.
* **`web/js/i18n.js`**: Adaptador i18n SSOT activo en `applyDomTranslations()` desde `__BEYNORA_DATA__.strings`.
* **`web/js/telemetry.js`**: Almacenamiento anónimo local-only sin borradores sensibles en `localStorage` (`saveLocalCase` eliminado) y exportación manual `downloadAnonymousTelemetryJson()`.

---

## 4. Pruebas Vigentes, Despliegue y Cuarentena (`tests/`, `dist/`, `quarantine/`)

* **`tests/calibration_golden_cases.json` & `tests/golden_tests.rs`**: Suite dorada Rust de `20` casos (`16` positivos + `4` controles negativos), validación de perfiles `0.9.1`, frontera `> 6` meses, `missing_salary_basis` y `ReceiptPayloadV2`.
* **`tests/isomorphic_parity.js` & `tests/webapp_features.test.js`**: Paridad matemática/criptográfica/DAG/Linter entre Rust y JS (`node --test`).
* **`tests/helpers/edge_cdp.js` & `tests/e2e_quine.test.js`**: Compuerta E2E Headless nativa sobre `Microsoft Edge` vía CDP (`Browser.close` race + `Page.printToPDF`): valida presupuesto `<= 80 KB` raw y `<= 27 KB` gzip `level 9`, CSP real, `#inputEvidenceFile`, montos G-01 + ISR en DOM sin falsa alarma Art. 518, Escolar limpio (`#btnCopyActaIt`/`#fbExencionWrap` ocultos), `.subgate-btn >= 44px`, caja `50x40mm` en `.sheet-compact`, limpieza visual DOM en `pagehide` (`persisted=false`) y PDF exacto de 1 hoja Carta.
* **`deploy_beynora.ps1` & `.github/workflows/deploy_pages.yml`**: Pipeline único de build, auditoría dual raw/gzip, guardia OPSEC en `git ls-files`, pruebas, despliegue automático en **GitHub Pages** (`Node 22`) y política git OPSEC (`Betsela Core` + UTC).
* **`dist/index.html`, `dist/beynora.html` & `dist/build_manifest.json`**: Artefactos finales compilados del Quine S1 v0.9.1 (`<= 80,000 B` raw, `<= 27,000 B` gzip, `<= 350` nodos DOM, `zero_network_verified: true`).
* **`quarantine/s2_s3/sistemas_expansion.js`**: Código diferido de Sistemas 2 y 3 retirado de `web/js/` (WIP = 1).

---

## 5. Documentación y Motores Estratégicos

* **`README.md`**, **`SPEC_S1.md`**, **`PROTOCOLO_PILOTO_5_USUARIOS.md`**, **`DEPLOYMENT_GUIDE.md`**, **`prd_mvp_beynora_sistema_1.md`** (congelado histórico), **`prd_beynora_sistemas_2_3_pendientes.md`**, **`sistemas_guia.md`**, **`start_beynora.bat`**.
* **`ciencia/`**: Kernel epistémico completo (`00_INDICE_Y_MATRIZ_EPISTEMICA.md` .. `07_TRANSICION_DISCURSO_A_CONDUCTA_Y_MARCO_RIESGO.md`, incluyendo `04_ARBITRAJE_EPISTEMICO.md` con 31 arbitrajes).
* **`moat/` & `pragma/`**: Estrategia asimétrica, análisis de incentivos y economía física de cero costo de servidor.
