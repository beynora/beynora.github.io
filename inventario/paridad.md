# Certificado de Paridad y Verificación Integral — Beynora v0.7 (Sistema 1)

**Estado:** Verificado en verde al 100% (`SLICE-01` .. `SLICE-30`, Decisiones `D-01` .. `D-26`)
**Alcance:** Sistema 1 Bipolar (`corporate_labor` + `k12_school_bullying`) · GitHub Pages + `file://`

---

## 1. Métricas del Artefacto Quine Compilado (`dist/`)

* **Artefactos idénticos:** `dist/beynora.html` y `dist/index.html` (+ `dist/.nojekyll`, `dist/_headers`, `dist/build_manifest.json`)
* **Tamaño observado:** `64,908` bytes (`63.39 KB` <= presupuesto estricto `65,000` bytes)
* **Nodos DOM reales en `<body>`:** `213` / `350`
* **Invarianza Cero-Red / CSP:** `zero_network_verified: true` (`0` `fetch()`, `0` `data:text/css`, `0` URLs remotas, CSP `connect-src 'none'`)

---

## 2. Cobertura Isomórfica y E2E v0.7

1. **Tarifa Oficial Art. 96 LISR (Anexo 8 RMF 2026):** 11 tramos en centavos enteros `u64`/`u128` en Rust (`tax.rs`) y `BigInt` en JS (`tax_calculator.js`), con paridad exacta de `0` centavos en los 20 casos golden (`calibration_golden_cases.json`).
2. **DAG UTF-8, Red-Flags y Puente de Oro:** `chars().count()` / `Array.from().length < 15`, puerta explícita `Node4GoldenBridge`, detector no destructivo `detect_red_flags` / `detectRedFlags`, 4 preguntas Popperianas, Entrega contra Pago (DvP) ante CFCRL y cita dual federal + estatal en escolar.
3. **Ergonomía, WebView y OPSEC:** `<dialog>` Top-Layer con guardia `Esc`, `autocomplete="off"`, purga en `pagehide`, `#webviewBanner` (`isInAppBrowser`), `#sheetCapacityBar` + auto-compactación `.sheet-compact` (`8pt`) a 1 página PDF incluso con narrativa larga, 5 Prebunks, checklist IT y botón `#btnCopyMinuta`.
4. **Poda Permanente:** Sistemas 2 y 3 en cuarentena; STT/audio, OCR pesado y sincronización cloud descartados permanentemente.
