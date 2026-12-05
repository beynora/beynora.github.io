# Beynora — SPEC S1 v1.0.1 (Fuente Operativa Canónica Multi-Quine LTR/RTL)

> **Estado:** Sistema 1 Bipolar Verificado End-to-End (`v1.0.1`) · Hosting Primario Cloudflare Pages (`dist/_headers` HTTP reales) + Espejo GitHub Pages ([`https://beynora.github.io/`](https://beynora.github.io/), `/en-us/`, `/fr-fr/`, `/he-il/`) + Modo Portable `file://`.
> **Propiedad Fiduciaria:** Sin fines de lucro · Costo de reposo `$0.00 USD/mes` · Red `C = 0 bits` (`connect-src 'none'`).
> **Documento Maestro:** [`prd_mvp_beynora_sistema_1.md`](prd_mvp_beynora_sistema_1.md) (local) permanece sincronizado hasta §24; esta especificación resume el contrato operativo vivo dentro del repositorio público y enlaza con la bitácora de campo [`PILOTO_N5_BITACORA.md`](PILOTO_N5_BITACORA.md).

---

## 1. Alcance y Frontera Operativa ($WIP = 1$)
- **Ámbitos activos:** `corporate_labor` (con 3 sub-compuertas México: `corporate_sox`, `pyme_stps`, `public_oic`) y `k12_school_bullying` (`tax_regime: NONE`).
- **Triage de seguridad física (no destructivo):** `detectEmergencyTriage` (`profiles/forensic_rules.json` -> `emergency_triage_terms`) detecta amenaza grave/violencia física/abuso sexual (`LIPT_42` o términos explícitos) y muestra protocolo de emergencia (`911`, PROFEDET / SIPINNA / Fiscalía) sin bloquear la emisión documental ni exfiltrar datos.
- **Alertas temporales multi-país (`prescription_warn_days`):** `evaluatePrescriptionAlert` lee la ventana declarativa de cada `LanguagePack` (`45` días en `es` Art. 518 LFT, `150` en `en-us`, `300` en `fr-fr`, `900` en `he-il`) y advierte fechas futuras (`is_valid_non_future_iso_date`).
- **Cuarentena y poda permanente (§20):** Sistemas 2/3 permanecen aislados en `quarantine/s2_s3/`. Se descartan permanentemente STT/audio, OCR pesado, EXIF binario, nube y reloj automático Día 30.

## 2. Presupuestos Invariantes de Ingeniería
| Métrica | Límite Duro | Verificación Mecánica |
| :--- | :--- | :--- |
| Quine Raw (`dist/index.html` = `dist/beynora.html`) | `<= 80,000 B` | `beynora-core --audit-budget` + CI |
| Quine Gzip (`zlib level 9`) | `<= 27,000 B` | Node CI + `deploy_beynora.ps1` + E2E |
| Nodos DOM reales en `<body>` | `<= 350` | `beynora-core --audit-budget` + `build_manifest.json` |
| Red y Superficie CSP | `C = 0 bits` (`0` `fetch()`, `0` `<select>`) | `--audit-budget` + Edge CDP `Log.entryAdded` |
| Estabilidad / Triage offline | `0` errores consola + `1` página física (`Letter` 215.9×279.4 mm en ES/EN, `A4` 210×297 mm en FR/HE) | `tests/e2e_quine.test.js` (`media: "print"` + `Page.printToPDF`) |

## 3. Motores Isomórficos Rust (`crates/beynora-core`) ↔ JS (`web/js/`)
- **Fiscal (`tax.rs` ↔ `tax_calculator.js`):** Centavos enteros `u64`/`u128` vs `BigInt`; tarifa mensual oficial Art. 96 LISR Anexo 8 RMF 2026 (11 tramos), Art. 93-XIII estricto (fracción `> 6` meses = `1` año exento; `<= 6` meses = `0`, 90 UMAs por año sobre separación), Art. 95 LISR, aviso sin fabricación de ISR ante sueldo `0` y visualización de ISR/tasa efectiva en panel.
- **DAG (`dag.rs` ↔ `dag_engine.js`):** Fail-Fast por personalidad jurídica, fecha cierta gregoriana verificada (`is_valid_non_future_iso_date`), prueba/hash, narrative length UTF-8 `chars().count() >= 15`, tipificación LIPT-5D + `LIPT_OTHER`, 4 preguntas Popperianas, toggle explícito `Node4GoldenBridge` y cotas Leymann (`>= 1/sem` y `>= 6m`). Reapertura de ámbito limpia `LIPT_OTHER`, preserva sub-compuertas declarativas (`defaultSubGate`) sin fugas `corporate_sox` y oculta controles laborales en escolar (`#btnCopyActaIt`, `#fbExencionWrap`).
- **Linter Forense (`linter.rs` ↔ `linter_forense.js`):** Fuente única `profiles/forensic_rules.json` (`rules`, `red_flag_terms`, `emergency_triage_terms`). Sanitización Unicode global no destructiva + triage y alertas sin reemplazos silenciosos en riesgos físicos.
- **Criptografía JCS (`crypto.rs` ↔ `crypto_ots.js`):** Canonicalización RFC 8785 UTF-16 (`ReceiptPayloadV2` / `beynora.receipt.v2` paridad verificada por vector compartido `tests/receipt_v2_vectors.json`) + SHA-256 WebCrypto/puro (`file://` compatible) + hash local en RAM para archivos `<= 25 MB` (`#inputEvidenceFile` con etiqueta localizada `evTag`) + QR ISO/IEC 18004 (`BEYNORA v2`, retrocompatible `v1`) + descarga JSON protegida (`rcptPrefix`, `!state.esValido`) y verificador offline independiente tanto en UI (`#inputReceiptFile`) como en CLI (`beynora-core --verify-receipt <archivo.json>`).
- **Integridad Fiscal/Temporal y Legibilidad (`tax_calculator.js`, `linter_forense.js`, `dag_engine.js`, `tests/readability_gate.test.js`):** Build dual compile-time (`__BEYNORA_MX_TAX__` en `vite.config.js`: `dist_webapp_mx/` vs `dist_webapp_intl/`) para podar ramas fiscales Art. 96 SAT de bundles internacionales; abstención fiscal explícita cuando `salarioMensual == 0`; veto estricto a fechas futuras o inválidas; presets en arreglo ordenado (`[G-01, G-11, ..., BLANK]`); y compuertas automáticas de legibilidad (`FH >= 70`/`INFLESZ >= 55` en ES, Flesch `>= 60` en EN, Kandel-Moles `>= 55` en FR y Abjad `<= 5.8` letras/palabra / `<= 14` palabras/oración en HE).
- **Guardia de Impresión y Sigilo (`print_guard.js`, `stealth_overlay.js`, `events_binder.js`, `app.js`):** Escala física unificada `9pt`/`8pt` con tokens `--page-w`/`--page-h` (`Letter`/`A4`) y guardia anti-Letter (`audit_paper_geometry_anti_letter`), `renderSeq` monotónico anti-race, `.sheet-compact` sin reversión, `.sheet-measure-host`, auditoría E2E en `Emulation.setEmulatedMedia({ media: "print" })`, `<dialog>` Top-Layer con guardia `Esc`, `pagehide` solo en RAM + limpieza DOM (`!e.persisted`), `.lang-switch a` Fitts `>= 44px` + `aria-current="page"` y banner `#draftLegalBanner` únicamente cuando `status != "human"`.
- **Motor Multi-Quine + RTL (`compiler/i18n_pack.rs`, `compiler/audit.rs`, `languages/{es,en-us,fr-fr,he-il}/`):** Emisión `--lang all` hacia `dist/{es-mx,en-us,fr-fr,he-il}/index.html` + `dist/lang_manifest.json` + checklists jurídicas (`LEGAL_REVIEW_CHECKLIST.md` en `en-us`/`fr-fr`/`he-il`), prueba E2E dual con/sin `dist/_headers` reales (Cloudflare Pages primario vs espejo GitHub Pages) y artefactos compilados en `dist/` reconstruidos en CI sin diffs HTML en Git.
