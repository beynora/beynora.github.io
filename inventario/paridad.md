# Certificado de Paridad y Verificación Integral — Beynora v0.9 (Sistema 1)

**Estado:** Ruta Crítica v0.9 (`SLICE-42`..`SLICE-52`, Decisiones `D-39`..`D-50`)
**Alcance:** Sistema 1 Bipolar (`corporate_labor` con 3 `sub_gates` aislados + `k12_school_bullying`) · GitHub Pages + `file://`

---

## 1. Métricas del Artefacto Quine Compilado (`dist/`)

* **Artefactos idénticos:** `dist/beynora.html` y `dist/index.html` (+ `dist/.nojekyll`, `dist/_headers`, `dist/build_manifest.json`)
* **Presupuesto físico:** `<= 80,000` bytes raw y `<= 27,000` bytes gzip (`zlib level 9`), con alerta informativa desde `72,000` B raw
* **Nodos DOM reales en `<body>`:** `<= 350` (`242` observados en compilación v0.9)
* **Invarianza Cero-Red / CSP:** `zero_network_verified: true` (`0` `fetch()`, `0` `data:text/css`, `0` URLs remotas, CSP `connect-src 'none'`, anti-`iframe`)

---

## 2. Cobertura Isomórfica y E2E v0.9

1. **Tarifa Oficial Art. 96 LISR 2026 + Art. 93-XIII Estricto:** 11 tramos en centavos enteros `u64`/`u128` en Rust (`tax.rs`) y `BigInt` en JS (`tax_calculator.js`), antigüedad `< 6` meses = `0` años exentos, y paridad exacta en los 20 casos golden (`calibration_golden_cases.json`).
2. **DAG UTF-8, `sub_gates` aislados, Triage Emergencia/Art. 518 LFT y `LIPT_OTHER`:** `chars().count() >= 15`, selector `corporate_sox` / `pyme_stps` / `public_oic` con `legal_citations` propias (0 SOX/D&O en PyME/OIC), triage de riesgo físico `detect_emergency_triage`/`detectEmergencyTriage` (`911`), alerta Art. 518 LFT (`>= 45` días), toggle `Node4GoldenBridge` y limpieza de `LIPT_OTHER` al cambiar ámbito.
3. **Integridad Física Móvil/Desktop, QR Verificable, Sellado `receipt.v2` y OPSEC:** `.sheet-compact` sin reversión, medición offscreen `.sheet-measure-host` en móvil `375px`, `pagehide` (`!e.persisted`) preservando `localStorage` anónimo hasta `Shift+Esc`, hash local SHA-256 `#inputEvidenceFile` ($\le 25\text{ MB}$), `beynora.receipt.v2` sensible a `sub_gate`/`rfc`/`domicilio`, QR verificable offline y Acta IT.
4. **Poda Permanente:** Sistemas 2 y 3 en cuarentena; Voss interactivo, reloj Día 30, EXIF binario, pena 200%, STT/audio, OCR pesado y sincronización cloud descartados permanentemente (§20 PRD).
