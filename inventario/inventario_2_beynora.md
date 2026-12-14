# Inventario Exhaustivo del Proyecto: Beynora (v5.0.0 — Single-SSOT, Flujo 4 Pasos + Entrega y Apple HIG)

> **Propósito del Documento:** Inventario maestro SSOT actualizado al corte **v5.0.0** (`SLICE-V5A-01..15` + `SLICE-V5B-01..14`, `D-V5-01..16`, `ARB-BEYNORA-49`). Registra `ProfileCapabilities` único en Rust, superficies desacopladas (`cedula_surface.js` Pasos 1–4, `delivery_surface.js` Ventanilla/Entrega y `verify_surface.js` ancho completo), Linter en U invertida (`diffWordsCompact`), Verificador 1:1 `facts_digest` SHA-256 + batch/relato exacto, modal portátil USB `#portableGuideModal` (con `#linkSha256Sums`), tipografía fluida en pantalla `>= 12px` (`9pt`/`8pt` en `@media print`), presupuesto **RFC 6928 `<= 95 KB` gzip / `<= 280 KB` raw** y especificación operativa en [`SPEC_S1.md`](../SPEC_S1.md).

---

## 1. Núcleo Rust y Compilador Multi-Quine (`crates/beynora-core/`)

* **`crates/beynora-core/Cargo.toml` & `Cargo.toml`**: Workspace Rust `beynora-core` (`sha2`, `hex`, `serde`, `serde_json`).
* **`crates/beynora-core/src/compiler/mod.rs`**: Orquestador dual Vite (`dist_webapp_mx/` + `dist_webapp_intl/`) -> Multi-Quine HTML (`--lang all`) con inyección de `guide.json`, `overlays`, `defaultJurisdiction`, `#draftLegalBannerSlot` dinámico fuera de `<header>` y manifiesto `dist/lang_manifest.json`.
* **`crates/beynora-core/src/compiler/overlays.rs`**: Descriptores de gobernanza dual (`OverlayDescriptor`), `build_quine_overlay_meta` (arranque `UNIVERSAL` `universal_ready` por defecto en `en-us`/`fr-fr`/`he-il` y `MX` nativo en `es-mx`) y guardia `validate_public_subgates_fail_closed` contra fugas SOX/D&O en vías públicas.
* **`crates/beynora-core/src/compiler/audit.rs`**: Auditorías deterministas `audit_html_invariants` (`<= 280 KB` raw / `<= 95 KB` gz RFC 6928 verificado en CI/deploy, `<= 420` DOM, `C = 0 bits`), `audit_i18n_coverage`, `audit_jurisdiction_anti_leak`, `audit_paper_geometry_anti_letter`, `audit_runtime_t_keys_coverage` y `audit_multilingual_invariants` (incluye veto `tx:` y veto `DvP`/`Garden Leave`/`Eligible for Rehire` en `es-mx`).
* **`crates/beynora-core/src/compiler/i18n_extract.rs`**: Extractor estático recursivo de invocaciones `t(...)`, `tx(...)` y expresiones ternarias `t(cond ? "a" : "b")` sobre `web/js/` (incluyendo `web/js/views/*.js`).
* **`crates/beynora-core/src/compiler/html_i18n.rs` & `crates/beynora-core/src/compiler/i18n_pack.rs`**: Partición `LCOM4=1` entre hidratación/metadatos HTML y carga/proyección de `LanguagePack`.
* **`crates/beynora-core/src/compiler/projection.rs`**: Proyección UI sin pérdidas con contratos JSON nombrados SSOT (`tax_mode`, `uma_daily_cents`, `uma_year`, `universal_guidance`, `caps` derivado desde `ProfileCapabilities`).
* **`crates/beynora-core/src/compiler/satellites.rs`**: Emisor estático `emit_satellites_and_checksums` (`abogados/index.html`, `en-us/lawyers.html`, `fr-fr/avocats.html`, `he-il/lawyers.html`, `guia/index.html`, cada uno `<= 12 KB`, `0` JS, CSP `default-src 'none'`) y generación de `dist/SHA256SUMS.txt`.
* **`crates/beynora-core/src/tax.rs`**: Motor fiscal MX en centavos `u64`/`u128` con tarifa Art. 96 LISR Anexo 8 RMF 2026 (11 tramos), Art. 93-XIII estricto (`> 6` meses) y abstención sin salario base.
* **`crates/beynora-core/src/dag.rs`**: Máquina DAG Fail-Fast con nodos `node_completed: [bool; 5]`, estado tri-estado `popperian_unanswered`, conteo Unicode (`chars().count() >= 15`), fecha gregoriana no futura, LIPT-5D y puerta `Node4GoldenBridge`.
* **`crates/beynora-core/src/linter.rs`**: Linter forense Anti-DARVO (`sanitize_facts`), detector `detect_red_flags` y `detect_emergency_triage` con filtrado interno por `scopes` (`laboral` vs `escolar` vs `all`) y `universal_guidance`.
* **`crates/beynora-core/src/crypto.rs`**: Canonicalización JCS (RFC 8785 UTF-16), `ReceiptPayloadV2`/`V3` (`tenure_tenths: u64`) y verificación offline `--verify-receipt`.
* **`crates/beynora-core/src/profile.rs`**: `ProfileCapabilities` SSOT único promovido a API pública, `SubGateConfig` polimórfico (`tax_mode`, `prescription_warn_days`, `oversight_basis`, `insurance_policy_type`) y validación tolerante a perfiles no-MX.

---

## 2. Configuraciones SSOT y Paquetes Multi-Idioma (`profiles/`, `languages/`)

* **`profiles/{corporate_labor,k12_school_bullying,forensic_rules}.json`**: SSOT base en español México (`corporate_labor`: 45 conductas LIPT-5D + 3 `sub_gates` aislados; `k12_school_bullying`: `18` conductas escolares reales A–E; `forensic_rules`: texto factual neutralizado y `emergency_triage_terms` con `scopes`).
* **`languages/{es,en-us,fr-fr,he-il}/`**: Cuatro paquetes completos LTR/RTL (`es-mx`, `en-us`, `fr-fr`, `he-il`) con `lang.toml`, `strings.json`, `presets.json`, `guide.json` (guía de abogado especialista, rutas públicas gratuitas, 5 preguntas filtro y `sub_gates` universales aislados por idioma), perfiles traducidos y `LEGAL_REVIEW_CHECKLIST.md` con gobernanza dual (`universal_ready` vs overlay `draft_legal_review`).
* **`profiles/stubs/`**: Perfiles diferidos Fase 2 (`border_consular.json`, `commercial_gpa.json`, `hospital_residency.json`) excluidos de S1 (`$WIP = 1`).

---

## 3. WebApp Modular Apple HIG y Motores Isomórficos (`web/`)

* **`vite.config.js` & `package.json`**: Build dual `dist_webapp_mx/` (`__BEYNORA_MX_TAX__: true`) y `dist_webapp_intl/` (`__BEYNORA_MX_TAX__: false`), más plugin `beynoraDevSsotPlugin` (`apply: 'serve'`) inyectando `__BEYNORA_DATA__` desde JSON en disco para desarrollo cero-drift (`dev_fallbacks.js` eliminado).
* **`web/index.html`**: Cascarón liviano (`<= 150` DOM estáticos) con cabecera `N = 3` en móvil (`#btnBackToEntry`, `#btnStealthToggle`, `#btnCaseMenu`), `#caseMenuPopover` simplificado (idioma/guía/reinicio completo `#btnPanicFull`), `#prePrintPaperSeg` sincronizado con `#ppItemPaper` y `#portableGuideModal` autocontenido con `#linkSha256Sums` para USB `file://`.
* **`web/css/{tokens,layout,mobile,sheet,print}.css`**: CSS lógico RTL-ready, tipografía fluida `>= 12px` en pantalla (`9pt`/`8pt` exclusivo de `@media print` y `.sheet-measure-host`), `.btn-apple:disabled` con borde discontinuo AAA `>= 7.0:1`, franja superior `<= 44px`, overlay de sigilo neutro `.stealth-overlay` y grilla amplia `.workspace-verify` / `.workspace-delivery`.
* **`web/js/views/{cedula_surface,delivery_surface,verify_surface}.js` & `web/js/view_model.js`**: Superficie `Mi Cédula` (Pasos 1–4 con `#selectJurisdiction` en Paso 1 y `#btnTaxDetailToggle` sin `<details>` anidado en Paso 3) desacoplada de `Entrega` (`delivery_surface.js`) y `Verificar` en ancho completo; `resolveSessionViewModel` orquesta Entrada y modos `cedula`/`delivery`/`verify` desde `__BEYNORA_DATA__`.
* **`web/js/icons.js`, `web/js/domain_labels.js` & `web/js/top_layer.js`**: Iconos SVG inline monocromos (`<= 1 KB`), traducción humana de enums sin jerga interna ni términos técnicos en UI, y gestión Top-Layer `<dialog>` con `inert` en `#siteHeader`/`#workspaceS1`.
* **`web/js/jurisdiction_resolver.js`**: Resolvedor ortogonal `resolveSessionViewModel` (`UNIVERSAL` vs overlay `NATIVE`, `ProfileCapabilities` SSOT sin poda ad-hoc) y `buildSpecialistGuide`.
* **`web/js/{app,case_ui_sync,events_binder,inspector_ui,sheet_renderer,print_guard,linter_forense,tax_calculator,dag_engine,crypto_ots,qr_svg,presets,i18n,stealth_overlay,telemetry,desk_controller,desk_ui,verify_controller,verify_events,verify_panel_ui,wizard_controller,lipt_catalog_ui,state_store}.js`**: Delegación $O(1)$, píldora Linter inline + diff por palabras + 1 clic restaurar, buscador sticky `#liptSearchInput` + `#liptSearchCount`, estado Ghost `BLANK` honesto (`data-formalized="true"`), aviso OPSEC en `#prePrintModal`, métricas agregadas sin campo PII `canal`, Verificador 1:1 `facts_digest` SHA-256 + CLI colapsable y `deriveStepReadinessFromDag`.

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
* **`INV-BEY-06` (Separación LCOM4=1 & Superficie Apple HIG `Cowan <= 4.50`):** Barra superior `<= 56px` + franja `<= 44px` (`N = 3` botones en móvil + menú `#caseMenuPopover` con idioma, Guía USB `#portableGuideModal` + `SHA256SUMS.txt` y reinicio `#btnPanicFull`), `#selectJurisdiction` en Paso 1, papel `#prePrintPaperSeg` en `#prePrintModal`, separación de `#btnStealthToggle` y `#btnPanicFull`, feedback en superficie `Entrega` (`delivery_surface.js`), y `LCOM4=1` entre `sheet_renderer.js` e `inspector_ui.js`.
* **`INV-BEY-07` (Satélites Localizados y Anti-Fuga Universal):** Los satélites (`abogados/`, `en-us/lawyers.html`, `fr-fr/avocats.html`, `he-il/lawyers.html`, `guia/`) enlazan su propio Quine localizado (`./index.html#verify` para EN/FR/HE); Universal Escolar y Emergencia filtran citas y siglas corporativas o regionales; la pantalla usa flujo legible `>= 12px` y `@media print` / `.sheet-measure-host` garantizan `1` página física intacta en A4 y Letter.
* **`INV-BEY-08` (Cobertura Multi-Variabilidad 4×2×2 + E2E + RFC 6928):** `tests/archetypes_simulation.test.js` y `tests/e2e_quine.test.js` validan `4 idiomas × 2 ámbitos × 2 jurisdicciones` sobre los Quines reales compilados en `dist/`, `sweepLineAabb()` `0` colisiones en `360×740`, presupuesto estricto `<= 280 KB raw / <= 95 KB gz` y cascarón estático `<= 240` con DOM vivo estratificado (`<= 150` Inicio, `<= 550` Mi Cédula 1–4 / Entrega, `<= 200` Verificar).
