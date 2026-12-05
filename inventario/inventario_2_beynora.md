# Inventario Exhaustivo del Proyecto: Beynora (v3.1.0 Sistema 1 Soberano + Satélites)

> **Propósito del Documento:** Inventario maestro SSOT actualizado al corte **v3.1.0** (`SLICE-137`..`SLICE-150`, Decisiones `D-121`..`D-134`). Registra la arquitectura activa de **Sistema 1 Universal + Country Overlays (`MX`, `US`, `FR`, `IL`)**, compactación en tuplas, ergonomía móvil `<= 320px` + `48px` Fitts, resumen copiable para abogado, escalera de fecha en 3 niveles, 5 satélites HTML sin JS + `SHA256SUMS.txt` y especificación operativa en [`SPEC_S1.md`](../SPEC_S1.md).

---

## 1. Núcleo Rust y Compilador Multi-Quine (`crates/beynora-core/`)

* **`crates/beynora-core/Cargo.toml` & `Cargo.toml`**: Workspace Rust `beynora-core` (`sha2`, `hex`, `serde`, `serde_json`).
* **`crates/beynora-core/src/compiler/mod.rs`**: Orquestador dual Vite (`dist_webapp_mx/` + `dist_webapp_intl/`) -> Multi-Quine HTML (`--lang all`) con inyección de `guide.json`, `overlays`, `defaultJurisdiction`, `#draftLegalBannerSlot` dinámico fuera de `<header>` y manifiesto `dist/lang_manifest.json`.
* **`crates/beynora-core/src/compiler/overlays.rs`**: Descriptores de gobernanza dual (`OverlayDescriptor`), `build_quine_overlay_meta` (arranque `UNIVERSAL` `universal_ready` por defecto en `en-us`/`fr-fr`/`he-il` y `MX` nativo en `es-mx`) y guardia `validate_public_subgates_fail_closed` contra fugas SOX/D&O en vías públicas.
* **`crates/beynora-core/src/compiler/audit.rs`**: Auditorías deterministas `audit_html_invariants` (`<= 140 KB` raw, `<= 350` DOM, `C = 0 bits`), `audit_i18n_coverage` (100% claves), `audit_jurisdiction_anti_leak` (anti-fuga MX), `audit_paper_geometry_anti_letter` (anti-Letter en A4 ignorando `<script>`) y `audit_multilingual_invariants` (0 mojibake UTF-8, 0 `Ley IV`/`Loi IV`, veto de jerga interna `PISO CERO`/`ZERO FLOOR`/`ZÉRO RÉSEAU`/`PUENTE DE ORO`/`FECHA CIERTA:`, euro posfijo FR, aislamiento BiDi en HE).
* **`crates/beynora-core/src/compiler/minify.rs`**: Minificador CSS/HTML seguro para UTF-8 multi-byte dentro de comillas, aliasing de variables CSS e inlining.
* **`crates/beynora-core/src/compiler/i18n_pack.rs`**: Descubrimiento y carga tipada de `LanguagePack`, `strings.json`, `presets.json`, `guide.json` y `project_runtime_strings_for_regime`.
* **`crates/beynora-core/src/compiler/projection.rs`**: Proyección UI sin pérdidas compactada en tuplas (`forensicRules`, `redFlagTerms`, `emergencyTriageTerms`) y cadenas `lipt_questions` (`id|shortMarker|dim|prompt|legal_marker`), `lipt_catalog`, `bridge_sheet_text` y poda de campos IT en escolar.
* **`crates/beynora-core/src/compiler/satellites.rs`**: Emisor estático `emit_satellites_and_checksums` (`abogados/index.html`, `en-us/lawyers.html`, `fr-fr/avocats.html`, `he-il/lawyers.html`, `guia/index.html`, cada uno `<= 12 KB`, `0` JS, CSP `default-src 'none'`) y generación de `dist/SHA256SUMS.txt`.
* **`crates/beynora-core/src/tax.rs`**: Motor fiscal MX en centavos `u64`/`u128` con tarifa Art. 96 LISR Anexo 8 RMF 2026 (11 tramos), Art. 93-XIII estricto (`> 6` meses) y abstención sin salario base.
* **`crates/beynora-core/src/dag.rs`**: Máquina DAG Fail-Fast con conteo Unicode (`chars().count() >= 15`), fecha gregoriana no futura, LIPT-5D, 4 preguntas Popperianas y puerta `Node4GoldenBridge`.
* **`crates/beynora-core/src/linter.rs`**: Linter forense Anti-DARVO (`sanitize_facts`), detector `detect_red_flags` y `detect_emergency_triage` con filtrado interno por `scopes` (`laboral` vs `escolar` vs `all`).
* **`crates/beynora-core/src/crypto.rs`**: Canonicalización JCS (RFC 8785 UTF-16), `ReceiptPayloadV2` (`tenure_tenths: u64`) y verificación offline `--verify-receipt`.
* **`crates/beynora-core/src/profile.rs`**: Schema declarativo con `SubGateConfig` polimórfico (`prescription_warn_days`, `oversight_basis`, `insurance_policy_type`, `tax_mode`, `bridge_sheet_text`) y validación tolerante a perfiles no-MX sin UMA.

---

## 2. Configuraciones SSOT y Paquetes Multi-Idioma (`profiles/`, `languages/`)

* **`profiles/{corporate_labor,k12_school_bullying,forensic_rules}.json`**: SSOT base en español México (`corporate_labor`: 45 conductas LIPT-5D + 3 `sub_gates` aislados; `k12_school_bullying`: `18` conductas escolares reales A–E; `forensic_rules`: texto factual neutralizado y `emergency_triage_terms` con `scopes`).
* **`languages/{es,en-us,fr-fr,he-il}/`**: Cuatro paquetes completos LTR/RTL (`es-mx`, `en-us`, `fr-fr`, `he-il`) con `lang.toml`, `strings.json`, `presets.json`, `guide.json` (guía de abogado especialista, rutas públicas gratuitas, 5 preguntas filtro y `sub_gates` universales aislados por idioma), perfiles traducidos y `LEGAL_REVIEW_CHECKLIST.md` con gobernanza dual (`universal_ready` vs overlay `draft_legal_review`).
* **`profiles/stubs/`**: Perfiles diferidos Fase 2 (`border_consular.json`, `commercial_gpa.json`, `hospital_residency.json`) excluidos de S1 (`$WIP = 1`).

---

## 3. WebApp Modular Apple HIG y Motores Isomórficos (`web/`)

* **`vite.config.js` & `package.json`**: Build dual `dist_webapp_mx/` (`__BEYNORA_MX_TAX__: true`) y `dist_webapp_intl/` (`__BEYNORA_MX_TAX__: false`), con `__BEYNORA_QUINE_BUILD__: true` para podar respaldos de desarrollo (`DEV_ES_STRINGS`, `GUIDE_TEXT` multi-idioma en JS) y `assetsInlineLimit: 0`.
* **`web/index.html`**: Wizard Apple HIG `3 Modos × 4 Pasos` con targets `>= 48px`, `<details id="localeSettingsDrawer">` (`ES · MX` / `EN · Universal · A4`), `#laboralSubGate` en Paso 1, `#btnCopyLawyerSummary` + `#timestampLadderNote` y `#specialistGuideStep4` único en Paso 4, `#btnJumpSpecialistGuide` en Modo 2, `#verifyPlainGuide` + `#linkLawyerSatellite` en Modo 3, `#confirmPurgeModal` y `#stealthTerminalOverlay`.
* **`web/css/{tokens,layout,sheet,print}.css`**: CSS 100% lógico RTL-ready, toolbar móvil 1 sola fila `<= 56px` con pliegue `#inputPromovente <= 320px`, `min-height: 48px` en controles interactivos, `.locale-drawer`, tarjetas de guía especialista y escala `transform:scale(.68)`.
* **`web/js/jurisdiction_resolver.js`**: Resolvedor ortogonal `resolveJurisdictionView` (`UNIVERSAL` vs overlay `NATIVE`, decodificando tuplas `emergencyTriageTerms`) y `buildSpecialistGuide` leyendo `window.__BEYNORA_DATA__.guide`.
* **`web/js/{app,events_binder,inspector_ui,sheet_renderer,print_guard,linter_forense,tax_calculator,dag_engine,crypto_ots,qr_svg,presets,i18n,stealth_overlay,telemetry,verify_and_desk_ui,wizard_controller,lipt_catalog_ui}.js`**: Motor isomórfico con decodificadores de tuplas/cadenas (`normalizeLiptQuestions`, `normalizeForensicRule`, `normalizeTermRule`), `buildLawyerSummaryText`, `resolveLawyerSatelliteHref`, polimorfismo `#lblRfc` (`lblSchoolGrade`) y conductas escolares sin `"LIPT-5D:"` en la hoja.

---

## 4. Pruebas Vigentes, Auditoría y Despliegue (`tests/`, `dist/`, `quarantine/`)

* **`tests/golden_tests.rs` & `tests/calibration_golden_cases.json`**: Unit tests + Golden Suite en Rust validando perfiles, Art. 96/93-XIII, JCS v2, `overlays`, `projection`, `satellites` y `audit_multilingual_invariants` v3.1.
* **`tests/{isomorphic_parity,webapp_features.test,readability_gate.test,e2e_quine.test,archetypes_simulation.test}.js`**: Suite Node + Edge Headless CDP cubriendo paridad Rust↔JS, guía especialista, legibilidad ES/EN/FR/HE Abjad, E2E 4 Quines en HTTP y `file://`, más **verificación sintética EMET Tier 2 de 5 arquetipos** (`360x740` WebView, handoff WhatsApp, Modo 3 + satélites/`SHA256SUMS.txt`, escuela K-12 y red-team Universal).
* **`deploy_beynora.ps1` & `.github/workflows/deploy_pages.yml`**: Pre-flight único + validación `SHA256SUMS.txt` + OPSEC `git ls-files` + publicación soberana en **GitHub Pages** sin Cloudflare Pages; `.gitattributes` EOL determinista; `0` debris con `ortho.exe debris beynora --strict`.
* **`quarantine/s2_s3/`**: Módulos diferidos de Sistemas 2 y 3 aislados fuera del bundle productivo (`$WIP = 1`).

---

## 5. Contrato Declarativo v3.2.0 (`INV-BEY-*` — Paridad 100% Backend ↔ UI)

* **`INV-BEY-01` (Contrato Único de Capacidades `ProfileCapabilities`):** Toda visibilidad de módulos UI (motor fiscal `tax`, cálculo de convenio `calc`, acta `itActa`, lista de respaldo `itChk`, prefijos `liptCodes`, `subGates`, `rehire`) se deriva declarativamente en `profile.rs` -> `projection.rs` (`caps`), eliminando bifurcaciones ad-hoc por ámbito o jurisdicción y preservando `it_backup_checklist` en `k12_school_bullying` y `uma_year` raíz.
* **`INV-BEY-02` (Proyección Automática i18n Zero-Drift):** `compiler/i18n_extract.rs` extrae todas las llamadas `t("...")` de `web/js/*.js` e `i18n_pack.rs` las proyecta automáticamente en `__BEYNORA_DATA__.strings`, validado fail-closed por `audit_runtime_t_keys_coverage` (0 claves crudas impresas).
* **`INV-BEY-03` (Criptografía RFC 8785 v3 + Compatibilidad v2):** `ReceiptPayloadV3` (`beynora.receipt.v3`) incorpora `jurisdiction_id`, `garden_leave_accepted` y `attached_files[]` con hashes SHA-256 de 64 caracteres hexadecimales completos, verificables por Rust y JS manteniendo retrocompatibilidad con `beynora.receipt.v2`.
* **`INV-BEY-04` (Verificación Forense Aislada — Modo 3):** `verify_controller.js` gestiona una sesión forense propia totalmente desacoplada de `state.digestSha256` del Modo 1, verificando recibos `v2`/`v3` y cada archivo anexo de manera determinista con tarjeta forense en panel derecho y limpieza estricta de clases de estado.
* **`INV-BEY-05` (Máquina de Estados Ortogonal):** `wizard_controller.js` gobierna de forma atómica `R_Mode × R_MobilePane × R_RightPanel`, eliminando la trampa móvil entre modos, ocultando controles ajenos al modo activo y consolidando un único indicador de progreso `1/4..4/4` y un único punto de estado/bloqueadores.
* **`INV-BEY-06` (Separación LCOM4=1 & Superficie Apple HIG `Cowan <= 4.50`):** Barra superior en 3 grupos (`≤ 4` controles primarios visibles + menú de caso `⋯` para `#btnPanic`, ejemplos, idioma, país/marco, guía portable y `SHA256SUMS.txt`), separación de `#btnStealthToggle` y `#btnPanic`, `#btnOpenFeedback` contextualizado junto al historial en Modo 2 sobre el pliegue, y `LCOM4=1` entre `sheet_renderer.js` e `inspector_ui.js`.
* **`INV-BEY-07` (Satélites Localizados y Anti-Fuga Universal):** Los satélites (`abogados/`, `en-us/lawyers.html`, `fr-fr/avocats.html`, `he-il/lawyers.html`, `guia/`) enlazan su propio Quine localizado en idioma y formato papel; Universal Escolar y Emergencia filtran citas y siglas corporativas o regionales; los presupuestos CSS (`--line-scale`, `--font-scale`, `--print-max-h`, flexbox `100dvh`) evitan recortes en móvil/escritorio/impresión A4 y Letter.
* **`INV-BEY-08` (Cobertura Multi-Variabilidad 4×2×2 + E2E):** `tests/archetypes_simulation.test.js` y `tests/e2e_quine.test.js` validan `4 idiomas × 2 ámbitos × 2 jurisdicciones` sobre los Quines reales compilados en `dist/`, con presupuesto estricto `<= 140 KB raw / <= 40 KB gz` y `<= 420` nodos DOM en `<body>`.
