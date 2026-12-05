# Inventario Exhaustivo del Proyecto: Beynora (v3.0.0 Sistema 1 Universal + Country Overlays)

> **Propósito del Documento:** Inventario maestro SSOT actualizado al corte **v3.0.0** (`SLICE-117`..`SLICE-136`, Decisiones `D-106`..`D-120`, commit base de código `de0039f`). Registra la arquitectura activa de **Sistema 1 Universal + Country Overlays (`MX`, `US`, `FR`, `IL`)**, guía interactiva de abogado especialista y rutas gratuitas, compilador Multi-Quine LTR/RTL (`<= 140,000 B` raw, `<= 40,000 B` gzip `zlib level 9`, `<= 350` DOM) y especificación operativa en [`SPEC_S1.md`](../SPEC_S1.md).

---

## 1. Núcleo Rust y Compilador Multi-Quine (`crates/beynora-core/`)

* **`crates/beynora-core/Cargo.toml` & `Cargo.toml`**: Workspace Rust `beynora-core` (`sha2`, `hex`, `serde`, `serde_json`).
* **`crates/beynora-core/src/compiler/mod.rs`**: Orquestador dual Vite (`dist_webapp_mx/` + `dist_webapp_intl/`) -> Multi-Quine HTML (`--lang all`) con inyección de `guide.json`, `overlays`, `defaultJurisdiction`, `#draftLegalBannerSlot` dinámico fuera de `<header>` y manifiesto `dist/lang_manifest.json`.
* **`crates/beynora-core/src/compiler/overlays.rs`**: Descriptores de gobernanza dual (`OverlayDescriptor`), `build_quine_overlay_meta` (arranque `UNIVERSAL` `universal_ready` por defecto en `en-us`/`fr-fr`/`he-il` y `MX` nativo en `es-mx`) y guardia `validate_public_subgates_fail_closed` contra fugas SOX/D&O en vías públicas.
* **`crates/beynora-core/src/compiler/audit.rs`**: Auditorías deterministas `audit_html_invariants` (`<= 140 KB` raw, `<= 350` DOM, `C = 0 bits`), `audit_i18n_coverage` (100% claves), `audit_jurisdiction_anti_leak` (anti-fuga MX), `audit_paper_geometry_anti_letter` (anti-Letter en A4 ignorando `<script>`) y `audit_multilingual_invariants` (0 mojibake UTF-8, 0 `Ley IV`/`Loi IV`, euro posfijo FR, aislamiento BiDi en HE).
* **`crates/beynora-core/src/compiler/minify.rs`**: Minificador CSS/HTML seguro para UTF-8 multi-byte dentro de comillas, aliasing de variables CSS e inlining.
* **`crates/beynora-core/src/compiler/i18n_pack.rs`**: Descubrimiento y carga tipada de `LanguagePack`, `strings.json`, `presets.json`, `guide.json` y `project_runtime_strings_for_regime`.
* **`crates/beynora-core/src/compiler/projection.rs`**: Proyección UI sin pérdidas (`lipt_catalog` para laboral y escolar, `bridge_sheet_text`, `scopes` en `emergency_triage_terms`, poda de campos IT en escolar).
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
* **`web/index.html`**: Wizard Apple HIG `3 Modos × 4 Pasos`, utilidades con `<select>` locales (`#selectLang`, `#selectJurisdiction`, `#selectPaperSize`), `#laboralSubGate` visible directamente en Paso 1, `#specialistGuideDrawer` y `#specialistGuideStep4`, `#confirmPurgeModal` y `#stealthTerminalOverlay` (`#workspaceS2`/`#workspaceS3` ausentes).
* **`web/css/{tokens,layout,sheet,print}.css`**: CSS 100% lógico RTL-ready, `content:"\2713"`, tarjetas de guía especialista (`.specialist-guide-card`, `.specialist-free-box`), múltiples alertas de emergencia (`.emergency-item`) y escala `transform:scale(.68)` en `.sheet-scale-frame` preservando visible el pie `SHA-256` en desktop.
* **`web/js/jurisdiction_resolver.js`**: Resolvedor ortogonal `resolveJurisdictionView` (`UNIVERSAL` vs overlay `NATIVE`) y `buildSpecialistGuide` leyendo `window.__BEYNORA_DATA__.guide` por idioma sin duplicar diccionarios de otros idiomas en producción.
* **`web/js/{app,events_binder,inspector_ui,sheet_renderer,print_guard,linter_forense,tax_calculator,dag_engine,crypto_ots,qr_svg,presets,i18n,stealth_overlay,telemetry,verify_and_desk_ui,wizard_controller,lipt_catalog_ui}.js`**: Motor isomórfico limpio de exportaciones residuales (`activeProfileForScope` privado; `getPresetList` retirado), euro posfijo en FR (`22 000,00 €`), omisión de asesoría fiscal privada en hoja impresa no-MX, soporte `#chkGardenLeave`, geometría dinámica `setPaperGeometry("A4"|"letter")` y triage `detectEmergencyTriage` múltiple filtrado por `ambito`.

---

## 4. Pruebas Vigentes, Auditoría y Despliegue (`tests/`, `dist/`, `quarantine/`)

* **`tests/golden_tests.rs` & `tests/calibration_golden_cases.json`**: `52` unit tests + `6` Golden Suite en Rust validando perfiles (`1.0.0` escolar con 18 conductas, `0.9.1` laboral con 45), Art. 96/93-XIII, JCS v2, `overlays` y `audit_multilingual_invariants`.
* **`tests/{isomorphic_parity,webapp_features.test,readability_gate.test,e2e_quine.test}.js`**: `22` pruebas Node + Edge Headless CDP cubriendo paridad Rust↔JS, resolver Universal/Overlay, guía especialista, legibilidad ES (`FH >= 70` / `INFLESZ >= 55`), EN (`Flesch >= 60`), FR (`Kandel-Moles >= 55`), Abjad HE (`<= 5.8` letras/pal., `<= 14` pal./oración) y E2E real sobre los 4 Quines en HTTP y `file://` (`<= 140 KB` raw, `<= 40 KB` gz, `<= 350` DOM, RTL, PDF 1 hoja).
* **`deploy_beynora.ps1` & `.github/workflows/deploy_pages.yml`**: Pre-flight único + OPSEC `git ls-files` + publicación en **GitHub Pages** (Cloudflare Pages estrictamente opcional); compatible con `ortho.exe debris beynora --strict` (`0` debris).
* **`quarantine/s2_s3/`**: Módulos diferidos de Sistemas 2 y 3 aislados fuera del bundle productivo (`$WIP = 1`).
