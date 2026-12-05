# Beynora — SPEC S1 v1.0.0 (Fuente Operativa Canónica Multi-Quine LTR/RTL)

> **Estado:** Sistema 1 Bipolar Verificado End-to-End (`v1.0.0`) · Multi-Quine GitHub Pages ([`https://beynora.github.io/`](https://beynora.github.io/), `/en-us/`, `/fr-fr/`, `/he-il/`) + Modo Portable `file://`.
> **Propiedad Fiduciaria:** Sin fines de lucro · Costo de reposo `$0.00 USD/mes` · Red `C = 0 bits` (`connect-src 'none'`).
> **Documento Maestro:** [`prd_mvp_beynora_sistema_1.md`](prd_mvp_beynora_sistema_1.md) (local) permanece sincronizado en §22 y §23; esta especificación resume el contrato operativo vivo dentro del repositorio público y enlaza con la bitácora de campo [`PILOTO_N5_BITACORA.md`](PILOTO_N5_BITACORA.md).

---

## 1. Alcance y Frontera Operativa ($WIP = 1$)
- **Ámbitos activos:** `corporate_labor` (con 3 sub-compuertas México: `corporate_sox`, `pyme_stps`, `public_oic`) y `k12_school_bullying` (`tax_regime: NONE`).
- **Triage de seguridad física (no destructivo):** `detectEmergencyTriage` (`profiles/forensic_rules.json` -> `emergency_triage_terms`) detecta amenaza grave/violencia física/abuso sexual (`LIPT_42` o términos explícitos) y muestra protocolo de emergencia (`911`, PROFEDET / SIPINNA / Fiscalía) sin bloquear la emisión documental ni exfiltrar datos.
- **Alertas temporales Art. 518 LFT:** `evaluatePrescriptionAlert` advierte fechas futuras o hechos con antigüedad `>= 45` días naturales en laboral (plazo de 2 meses de prescripción en separación).
- **Cuarentena y poda permanente (§20):** Sistemas 2/3 permanecen aislados en `quarantine/s2_s3/`. Se descartan permanentemente STT/audio, OCR pesado, EXIF binario, nube y reloj automático Día 30.

## 2. Presupuestos Invariantes de Ingeniería
| Métrica | Límite Duro | Verificación Mecánica |
| :--- | :--- | :--- |
| Quine Raw (`dist/index.html` = `dist/beynora.html`) | `<= 80,000 B` | `beynora-core --audit-budget` + CI |
| Quine Gzip (`zlib level 9`) | `<= 27,000 B` | Node CI + `deploy_beynora.ps1` + E2E |
| Nodos DOM reales en `<body>` | `<= 350` | `beynora-core --audit-budget` + `build_manifest.json` |
| Red y Superficie CSP | `C = 0 bits` (`0` `fetch()`, `0` `<select>`) | `--audit-budget` + Edge CDP `Log.entryAdded` |
| Estabilidad / Triage offline | `0` errores consola + `1` página Carta (`215.9 x 279.4 mm`) | `tests/e2e_quine.test.js` (`Page.printToPDF`) |

## 3. Motores Isomórficos Rust (`crates/beynora-core`) ↔ JS (`web/js/`)
- **Fiscal (`tax.rs` ↔ `tax_calculator.js`):** Centavos enteros `u64`/`u128` vs `BigInt`; tarifa mensual oficial Art. 96 LISR Anexo 8 RMF 2026 (11 tramos), Art. 93-XIII estricto (fracción `> 6` meses = `1` año exento; `<= 6` meses = `0`, 90 UMAs por año sobre separación), Art. 95 LISR, aviso sin fabricación de ISR ante sueldo `0` y visualización de ISR/tasa efectiva en panel.
- **DAG (`dag.rs` ↔ `dag_engine.js`):** Fail-Fast por personalidad jurídica, fecha cierta, prueba/hash, narrative length UTF-8 `chars().count() >= 15`, tipificación LIPT-5D + `LIPT_OTHER`, 4 preguntas Popperianas, toggle explícito `Node4GoldenBridge` y cotas Leymann (`>= 1/sem` y `>= 6m`). Reapertura de ámbito limpia `LIPT_OTHER` y oculta controles laborales en escolar (`#btnCopyActaIt`, `#fbExencionWrap`).
- **Linter Forense (`linter.rs` ↔ `linter_forense.js`):** Fuente única `profiles/forensic_rules.json` (`rules`, `red_flag_terms`, `emergency_triage_terms`). Sanitización Unicode global no destructiva + triage y alertas sin reemplazos silenciosos en riesgos físicos.
- **Criptografía JCS (`crypto.rs` ↔ `crypto_ots.js`):** Canonicalización RFC 8785 UTF-16 (`ReceiptPayloadV2` / `beynora.receipt.v2` paridad verificada por vector compartido `tests/receipt_v2_vectors.json`) + SHA-256 WebCrypto/puro (`file://` compatible) + hash local en RAM para archivos `<= 25 MB` (`#inputEvidenceFile`) + QR ISO/IEC 18004 (`BEYNORA v2`, retrocompatible `v1`) + descarga JSON protegida (`!state.esValido`) y verificador offline independiente (`verifyReceiptJsonBundle` en `#inputReceiptFile`).
- **Integridad Fiscal/Temporal y Legibilidad (`tax_calculator.js`, `linter_forense.js`, `dag_engine.js`, `tests/readability_gate.test.js`):** Abstención fiscal explícita cuando `salarioMensual == 0` (`"Pendiente sueldo"` + aclaración en Cédula sin neto ficticio), veto estricto a fechas futuras o inválidas (`isValidNonFutureIsoDate`), presets `G-11` sin falso `911` ni fuga `subGate`, y compuerta automática de legibilidad Fernández-Huerta (`>= 70`) / INFLESZ (`>= 55`) sobre texto dirigido a la víctima.
- **Guardia de Impresión y Sigilo (`print_guard.js`, `stealth_overlay.js`, `app.js`):** Escala física unificada `9pt`/`8pt` pantalla/clon/`print.css`, caja `50 × 40 mm` preservada, `renderSeq` monotónico anti-race, `.sheet-compact` sin reversión, medición offscreen `.sheet-measure-host` ejecutada tras `renderSheetSeal()`, auditoría E2E en `Emulation.setEmulatedMedia({ media: "print" })`, `<dialog>` Top-Layer con guardia `Esc`, `pagehide` solo en RAM + limpieza DOM de hoja y badges (`!e.persisted`), telemetría anónima hasta `Shift+Esc`, doble toque Stealth en `.suite-brand`, Fitts `>= 44px` + `env(safe-area-inset-bottom)` y bloqueo anti-`iframe`.
- **Motor Multi-Quine + RTL (`compiler/i18n_pack.rs`, `compiler/audit.rs`, `languages/{es,en-us,fr-fr,he-il}/`):** Emisión `--lang all` de 4 artefactos estancos (`es-mx` Letter LTR, `en-us` Letter LTR `US_IRC_104_GUIDANCE`, `fr-fr` A4 LTR `FR_CGI_80_DUODECIES_GUIDANCE`, `he-il` A4 RTL `IL_ITO_9_7A_GUIDANCE` con aislamiento `.ltr-iso` sobre SHA-256/QR/fechas) + `dist/lang_manifest.json`, compuertas P5 (`coverage == 1.0`, veto anti-fuga MX y CSS lógico) y navegación estática `<nav class="lang-switch no-print">`.
