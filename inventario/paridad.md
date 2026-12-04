# Certificado de Paridad y Verificación Integral — Beynora v0.9.1 (Sistema 1)

**Estado:** Ruta Crítica v0.9.1 (`SLICE-53`..`SLICE-61`, Decisiones `D-51`..`D-59`)
**Alcance:** Sistema 1 Bipolar (`corporate_labor` con 3 `sub_gates` aislados + `k12_school_bullying`) · GitHub Pages + `file://`

---

## 1. Métricas del Artefacto Quine Compilado (`dist/`)

* **Artefactos idénticos:** `dist/beynora.html` y `dist/index.html` (+ `dist/.nojekyll`, `dist/_headers`, `dist/build_manifest.json`)
* **Presupuesto físico:** `<= 80,000` bytes raw y `<= 27,000` bytes gzip (`zlib level 9`), con alerta informativa desde `72,000` B raw
* **Nodos DOM reales en `<body>`:** `<= 350` (`247` observados en compilación v0.9.1)
* **Invarianza Cero-Red / CSP y OPSEC:** `zero_network_verified: true` (`0` `fetch()`, `0` `data:text/css`, `0` URLs remotas, CSP `connect-src 'none'`, anti-`iframe` + guardia CI anti-fugas sobre archivos rastreados)

---

## 2. Cobertura Isomórfica y E2E v0.9.1

1. **Tarifa Oficial Art. 96 LISR 2026 + Art. 93-XIII Estricto (`> 6` meses):** 11 tramos en centavos enteros `u64`/`u128` en Rust (`tax.rs`) y `BigInt` en JS (`tax_calculator.js`), fracción estrictamente mayor a `6` meses (`> 6.0` = `1` año exento; `<= 6.0` = `0`), visibilidad ISR/tasa en UI, manejo limpio de sueldo `0` y paridad exacta en los 20 casos golden (`calibration_golden_cases.json`).
2. **DAG UTF-8, `sub_gates` aislados, Escolar Limpio y Triage Emergencia/Art. 518 LFT:** `chars().count() >= 15`, selector `corporate_sox` / `pyme_stps` / `public_oic` con `legal_citations` propias y Fitts `>= 44px`, aislamiento escolar sin `#btnCopyActaIt` ni `#fbExencionCheck`, fechas recientes en `G-01`/`G-11` (`0` falsas alarmas al cargar), triage `911`, alerta Art. 518 LFT (`>= 45` días) y limpieza de `LIPT_OTHER`.
3. **Integridad Física 1:1, QR `BEYNORA v2`, Paridad `ReceiptPayloadV2` y OPSEC:** Escala unificada `9pt`/`8pt` pantalla/clon/`print.css` con caja `50 × 40 mm` preservada, medición `.sheet-measure-host` tras `renderSheetSeal()`, `pagehide` (`!e.persisted`) limpiando RAM + DOM de Hoja Carta y diálogos, `ReceiptPayloadV2` espejo Rust↔JS con `tenure_tenths`, descarga JSON offline y QR `BEYNORA v2` retrocompatible.
4. **Poda Permanente:** Sistemas 2 y 3 en cuarentena; Voss interactivo, reloj Día 30, EXIF binario, pena 200%, STT/audio, OCR pesado y sincronización cloud descartados permanentemente (§20 PRD).
